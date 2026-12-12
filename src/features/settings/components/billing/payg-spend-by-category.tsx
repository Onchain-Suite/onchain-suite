import { memo } from "react";

import type { PaygMeterSpend } from "@/billing/contracts";
import { formatLedgerUsd, meterLabel } from "@/settings/utils/payg-wallet";

export interface PaygSpendByCategoryProps {
  spend: readonly PaygMeterSpend[];
}

/** Lifetime spend per cost category. Renders nothing when there is none. */
export const PaygSpendByCategory = memo(function PaygSpendByCategory({
  spend,
}: PaygSpendByCategoryProps) {
  if (spend.length === 0) return null;
  return (
    <div className="mt-4 border-t border-border/50 pt-3">
      <div className="mb-2 text-xs font-medium text-foreground">
        Spent by category
      </div>
      <div className="space-y-1">
        {spend.map((s) => (
          <div
            key={s.meter}
            className="flex items-center justify-between text-xs text-muted-foreground"
          >
            <span className="truncate">
              {meterLabel(s.meter)}
              {s.quantity > 0 ? (
                <span className="text-muted-foreground/70">
                  {" "}
                  · {s.quantity.toLocaleString()}
                </span>
              ) : null}
            </span>
            <span className="shrink-0 tabular-nums text-foreground">
              {formatLedgerUsd(s.spentUsd)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
});
