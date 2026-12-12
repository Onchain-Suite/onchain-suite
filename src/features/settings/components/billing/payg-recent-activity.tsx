import { memo } from "react";

import {
  formatLedgerUsd,
  type LedgerEntryView,
} from "@/settings/utils/payg-wallet";

export interface PaygRecentActivityProps {
  ledger: readonly LedgerEntryView[];
}

/** The latest ledger entries. Renders nothing when there are none. */
export const PaygRecentActivity = memo(function PaygRecentActivity({
  ledger,
}: PaygRecentActivityProps) {
  if (ledger.length === 0) return null;
  return (
    <div className="mt-4 space-y-1 border-t border-border/50 pt-3">
      <div className="mb-1 text-xs font-medium text-foreground">
        Recent activity
      </div>
      {ledger.map((entry) => {
        const known = Number.isFinite(entry.amountUsd);
        return (
          <div
            key={entry.key}
            className="flex items-center justify-between text-xs text-muted-foreground"
          >
            <span className="truncate">{entry.label}</span>
            <span className="flex shrink-0 items-center gap-2">
              {entry.when ? <span>{entry.when}</span> : null}
              <span
                className={
                  known && entry.amountUsd > 0
                    ? "text-success"
                    : "text-foreground"
                }
              >
                {known ? formatLedgerUsd(entry.amountUsd) : "-"}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
});
