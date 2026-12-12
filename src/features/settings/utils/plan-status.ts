import type { OrgSubscriptionResponse } from "@/billing";
import {
  subscriptionStatus,
  toTitle,
} from "@/settings/utils/subscription-status";

export type PlanStatusTone = "success" | "danger" | "pending";

export interface PlanStatusView {
  /** Empty when there is no status: rendered as a dash. */
  label: string;
  note?: string;
  tone: PlanStatusTone;
}

/**
 * The STATUS tile: prefer the org's Stripe subscription lifecycle (so a
 * scheduled cancel reads "Canceling · ends <date>"). Fall back to the legacy
 * status for orgs with no Stripe subscription (crypto/admin) or before the
 * endpoint ships.
 */
export function planStatusView(
  orgSub: OrgSubscriptionResponse | undefined,
  billingStatus: string
): PlanStatusView {
  const lifecycle = subscriptionStatus(orgSub);
  const legacy = billingStatus.toLowerCase();
  const tone: PlanStatusTone =
    lifecycle.tone ??
    (legacy.includes("active")
      ? "success"
      : legacy.includes("past") || legacy.includes("cancel")
        ? "danger"
        : "pending");
  return {
    label: lifecycle.label || toTitle(billingStatus),
    note: lifecycle.note,
    tone,
  };
}
