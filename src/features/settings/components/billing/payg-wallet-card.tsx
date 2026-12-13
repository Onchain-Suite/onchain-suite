"use client";

import { PaygRecentActivity } from "./payg-recent-activity";
import { PaygSpendByCategory } from "./payg-spend-by-category";
import { PaygTopUpDialog } from "./payg-top-up-dialog";
import { PaygWalletError } from "./payg-wallet-error";
import { PaygWalletHeader } from "./payg-wallet-header";
import { PaygWalletLoading } from "./payg-wallet-loading";
import { PAYG_PANEL_CLASS } from "@/settings/constants/payg-wallet";
import { usePaygTopUp } from "@/settings/hooks/use-payg-top-up";
import { usePaygWallet } from "@/settings/hooks/use-payg-wallet";

export interface PaygWalletCardProps {
  /** The plan's slug or name; empty while the plan is unknown. */
  planKey: string;
}

/**
 * Prepaid usage wallet (Pay-As-You-Go). Shown for `payg` orgs, and for
 * subscription orgs too - mid-cycle overage falls back to this wallet
 * (docs/backend.md 2026-07-22), so exhausted teams top up here instead of
 * being cut off. Renders nothing when the wallet endpoint is unavailable.
 */
export function PaygWalletCard({ planKey }: PaygWalletCardProps) {
  const topUp = usePaygTopUp();
  const wallet = usePaygWallet();

  if (wallet.isLoading) return <PaygWalletLoading />;
  if (wallet.isError) {
    return (
      <PaygWalletError
        isRetrying={wallet.isFetching}
        onRetry={() => wallet.refetch()}
      />
    );
  }
  if (!wallet.view) return null;

  return (
    <div className={PAYG_PANEL_CLASS}>
      <PaygWalletHeader
        planKey={planKey}
        balanceUsd={wallet.view.balanceUsd}
        lowBalance={wallet.view.lowBalance}
        onTopUp={topUp.openDialog}
      />
      <PaygSpendByCategory spend={wallet.view.spend} />
      <PaygRecentActivity ledger={wallet.view.ledger} />
      <PaygTopUpDialog topUp={topUp} />
    </div>
  );
}
