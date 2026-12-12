import { Button } from "@/components/ui/button";

import { formatUsd, MISSING } from "@/utils/number-format";

import { PaygWalletIcon } from "./payg-wallet-icon";
import { isPaygPlanName } from "@/settings/utils/payg-wallet";

export interface PaygWalletHeaderProps {
  planName: string;
  /** Null when unknown: shown as a dash, never as $0. */
  balanceUsd: number | null;
  lowBalance: boolean;
  onTopUp: () => void;
}

/** The balance, what it pays for, a low-balance warning and the Top up button. */
export function PaygWalletHeader({
  planName,
  balanceUsd,
  lowBalance,
  onTopUp,
}: PaygWalletHeaderProps) {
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
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {isPaygPlanName(planName)
              ? "Your plan is usage-based - sends, on-chain reads, and AI are metered from this balance ($1/1k messages · $10/10k on-chain · $6/1k AI)."
              : "When your monthly plan allowance runs out, usage continues from this wallet at pay-as-you-go rates instead of stopping."}
          </p>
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
