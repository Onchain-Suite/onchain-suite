import { memo } from "react";

import { ExclusionChip } from "@/campaigns/components/campaign-form/audience/exclusion-chip";
import type { ExclusionRow } from "@/campaigns/utils/audience-step-exclusions";

interface ExclusionsPanelProps {
  exclusions: ExclusionRow[];
  totalRecipientCount: number | null;
  everyoneReachable: number | null;
  onToggleInternal: () => void;
}

/**
 * "Don't send to": the exclusion filters. Suppressed/unsubscribed is always
 * applied (compliance, locked). Counts come from the estimate.
 */
export const ExclusionsPanel = memo(function ExclusionsPanel({
  exclusions,
  totalRecipientCount,
  everyoneReachable,
  onToggleInternal,
}: ExclusionsPanelProps) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-foreground">Don&apos;t send to</p>
      <div className="flex flex-wrap gap-2">
        {exclusions.map((row) => (
          <ExclusionChip key={row.key} row={row} onToggle={onToggleInternal} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {totalRecipientCount !== null && everyoneReachable !== null
          ? `${totalRecipientCount.toLocaleString()} selected · ${everyoneReachable.toLocaleString()} can receive this. Every one of the rest is listed above.`
          : "Everything listed above is already removed from the estimate."}
      </p>
    </div>
  );
});
