import { CoreCapabilities } from "./core-capabilities";
import { IncludedRows } from "./included-rows";
import {
  PAYG_INCLUDED,
  SEND_INCLUDED,
  TIER_ALLOWANCES,
} from "@/billing/constants/plan-picker";
import type { PlanSelection } from "@/billing/types/plan-picker";

interface PlanIncludedSectionProps {
  selection: PlanSelection;
  isEmptySuite: boolean;
  resolvedPlan: string;
  planLabel: string | undefined;
}

/** What you get at this size. */
export function PlanIncludedSection({
  selection,
  isEmptySuite,
  resolvedPlan,
  planLabel,
}: PlanIncludedSectionProps) {
  const rows = isEmptySuite
    ? PAYG_INCLUDED
    : selection === "send"
      ? SEND_INCLUDED
      : (TIER_ALLOWANCES[resolvedPlan] ?? TIER_ALLOWANCES.launch);
  return (
    <div className="mt-5 border-t border-border pt-4">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {isEmptySuite
          ? "Pay-as-you-go includes"
          : `${planLabel ?? "This plan"} includes`}
      </p>
      <IncludedRows rows={rows} />
      {selection !== "send" ? <CoreCapabilities /> : null}
    </div>
  );
}
