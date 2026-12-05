import type { CampaignAudienceEstimate } from "@/campaigns/campaigns.service";
import { DEFAULT_SUNSET_INACTIVE_DAYS } from "@/campaigns/constants/audience-step";
import { asCount } from "@/campaigns/utils/audience-step-estimate";

export type ExclusionKey =
  | "suppressed"
  | "unsubscribed"
  | "invalidAddress"
  | "pendingOptin"
  | "quarantined"
  | "internal"
  | "sunset";

export interface ExclusionRow {
  key: ExclusionKey;
  label: string;
  count: number | null;
  /** Rendered as ticked: the exclusion is in force. */
  applied: boolean;
  hint: string;
  /** The one row the sender can change: renders as a toggle button. */
  toggle?: boolean;
}

export interface ExclusionsInput {
  estimateBreakdown: CampaignAudienceEstimate | null;
  isWalletChannel: boolean;
  isPush: boolean;
  excludeInternal: boolean;
  sendToUnengaged: boolean;
}

/**
 * One row per reason the backend reports, in the order it applies them. The
 * buckets are disjoint and partition the selection, so "15 selected, 14 will
 * receive it" can always account for the difference.
 *
 * "Messaged recently" is dropped because it is exactly the Smart sending
 * toggle (backend: excludedBySmartSending === messagedRecently).
 */
export const buildExclusions = (input: ExclusionsInput): ExclusionRow[] => {
  const { estimateBreakdown, isWalletChannel, excludeInternal } = input;
  const sunsetDays =
    asCount(estimateBreakdown?.sunsetInactiveDays) ??
    DEFAULT_SUNSET_INACTIVE_DAYS;
  const noun = isWalletChannel ? "wallets" : "contacts";
  const rows: ExclusionRow[] = [
    {
      key: "suppressed",
      label: "Hard-bounced & complained",
      count: asCount(estimateBreakdown?.suppressed),
      applied: true,
      hint: "Always excluded - mailing a hard bounce or a complaint is what drives the domain into its warm-up stop.",
    },
    {
      key: "unsubscribed",
      label: "Unsubscribed",
      count: asCount(estimateBreakdown?.unsubscribed),
      applied: true,
      hint: "Always excluded - they asked not to receive this.",
    },
    {
      key: "invalidAddress",
      label: "Address does not exist",
      count: asCount(estimateBreakdown?.invalidAddress),
      applied: true,
      hint: "Always excluded - the verifier established the mailbox does not exist, so this is a guaranteed hard bounce.",
    },
    {
      key: "pendingOptin",
      label: "Never confirmed their subscription",
      count: asCount(estimateBreakdown?.pendingOptin),
      applied: true,
      hint: "Always excluded - double opt-in was never confirmed, so nobody has agreed to this.",
    },
    {
      key: "quarantined",
      label: "Held over plan capacity or pending verification",
      count: asCount(estimateBreakdown?.quarantined),
      applied: true,
      hint: "Held until the reason clears - over the plan's contact capacity, or waiting on verification.",
    },
    {
      // The one row the sender can change.
      key: "internal",
      label: isWalletChannel
        ? "Internal / team wallets"
        : "Internal / team contacts",
      count: asCount(estimateBreakdown?.internal),
      applied: excludeInternal,
      toggle: true,
      hint: excludeInternal
        ? `Withheld from this campaign. Click to include internal / team ${noun}.`
        : `Included in this campaign. Click to withhold it from internal / team ${noun}.`,
    },
    // Unengaged (sunset): skipped by default. Changed with the "Include
    // unengaged contacts" switch, which confirms first, so the chip is
    // read-only.
    {
      key: "sunset",
      label: input.isPush ? "Unengaged wallets" : "Unengaged contacts",
      count: asCount(estimateBreakdown?.sunsetExcluded),
      applied: !input.sendToUnengaged,
      hint: input.sendToUnengaged
        ? `Included in this send. No opens or clicks in ${sunsetDays} days, or 11 sends in a row without one.`
        : `Skipped - no opens or clicks in ${sunsetDays} days, or 11 sends in a row without one. Use "Include unengaged contacts" below to change this.`,
    },
  ];
  return rows.filter((row) => {
    // Toggles always show: their whole job is to be available before anyone is
    // tagged, and before the first estimate resolves.
    if (row.toggle === true) return true;
    // Locked hygiene rows show only once the estimate has resolved with a real
    // count > 0. Treating null as "show" flashed all the compliance chips
    // during load, then dropped them when real zeros arrived (layout shift).
    if (estimateBreakdown === null) return false;
    return (row.count ?? 0) > 0;
  });
};
