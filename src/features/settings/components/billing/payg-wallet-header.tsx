import { Button } from "@/components/ui/button";

import { formatUsd, MISSING } from "@/utils/number-format";

import { PaygWalletIcon } from "./payg-wallet-icon";
import { walletPlanCopy } from "@/settings/utils/payg-wallet";

export interface PaygWalletHeaderProps {
  /** The plan's slug or name; empty while the plan is unknown. */
  planKey: string;
  /** Null when unknown: shown as a dash, never as $0. */
  balanceUsd: number | null;
  lowBalance: boolean;
  onTopUp: () => void;
}

/** The balance, what it pays for, a low-balance warning and the Top up button. */
export function PaygWalletHeader({
  planKey,
  balanceUsd,
  lowBalance,
  onTopUp,
}: PaygWalletHeaderProps) {
  const planCopy = walletPlanCopy(planKey);
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <PaygWalletIcon />
        <div>
          <div className="text-sm font-medium text-foreground">
            Usage wallet
          </div>
          <div className="mt-1 text-2xl font-semibold text-foreground">
            {balanceUsd === null ? (
              <>
                <span aria-hidden="true">{MISSING}</span>
                <span className="sr-only">No data</span>
              </>
            ) : (
              formatUsd(balanceUsd)
            )}
          </div>
          {planCopy ? (
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {planCopy}
            </p>
          ) : null}
          {lowBalance ? (
            <p className="mt-1 text-xs font-medium text-destructive">
              Balance is low - top up to keep sends and AI running.
            </p>
          ) : null}
        </div>
      </div>
      <Button variant="outline" className="rounded-xl" onClick={onTopUp}>
        Top up
      </Button>
    </div>
  );
}
