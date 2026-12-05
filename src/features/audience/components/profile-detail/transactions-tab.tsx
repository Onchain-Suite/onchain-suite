import { memo } from "react";

import { ChainLogo } from "@/components/common";
import { CopyButton } from "@/components/common/copy-button";

import type { AudienceProfileTransaction } from "@/audience/audience.service";
import { CubeIcon } from "@/audience/components/profile-detail/profile-detail-icons";
import { RegionHeading } from "@/audience/components/profile-detail/region-heading";
import {
  formatDateTime,
  formatRelativeTime,
  shortenWallet,
} from "@/audience/utils";
import {
  formatTransactionAmount,
  transactionDirection,
} from "@/audience/utils/profile-detail-derive";
import { formatUsd } from "@/audience/utils/profile-detail-format";

interface TransactionRowProps {
  tx: AudienceProfileTransaction;
  walletFull: string;
}

const TransactionRow = memo(function TransactionRow({
  tx,
  walletFull,
}: TransactionRowProps) {
  const direction = transactionDirection(tx, walletFull);
  const timeAbsolute = formatDateTime(tx.blockTimestamp);
  const timeRelative = formatRelativeTime(tx.blockTimestamp);
  return (
    <div className="flex items-center justify-between rounded-xl p-4 transition-colors hover:bg-muted/50">
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
          <CubeIcon
            className="h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-1.5">
            {tx.chain ? <ChainLogo chain={tx.chain} size={14} /> : null}
            <code
              className="truncate font-mono text-sm font-medium text-foreground"
              title={tx.hash}
            >
              {shortenWallet(tx.hash)}
            </code>
            <CopyButton value={tx.hash} label="Copy transaction hash" />
            {direction === "in" ? (
              <span className="shrink-0 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success ring-1 ring-success/20">
                Received
              </span>
            ) : direction === "out" ? (
              <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-border">
                Sent
              </span>
            ) : null}
          </div>
          <p className="truncate text-sm text-muted-foreground">
            {shortenWallet(tx.from)} → {shortenWallet(tx.to)}
          </p>
        </div>
      </div>
      <div className="shrink-0 text-right">
        <p className="font-medium text-foreground">
          {typeof tx.valueUsd === "number"
            ? formatUsd(tx.valueUsd)
            : formatTransactionAmount(tx)}
        </p>
        <p
          className="text-xs text-muted-foreground"
          title={timeAbsolute.length > 0 ? timeAbsolute : undefined}
        >
          {timeRelative.length > 0
            ? timeRelative
            : timeAbsolute.length > 0
              ? timeAbsolute
              : tx.blockTimestamp}
        </p>
      </div>
    </div>
  );
});

interface TransactionsTabProps {
  isLoading: boolean;
  items: AudienceProfileTransaction[] | undefined;
  walletFull: string;
}

export const TransactionsTab = memo(function TransactionsTab({
  isLoading,
  items,
  walletFull,
}: TransactionsTabProps) {
  const rows = items ?? [];
  return (
    <div>
      <RegionHeading
        title="Transactions"
        description="Onchain transactions from tracked chains."
      />
      <div className="space-y-3">
        {isLoading ? (
          <>
            <div className="h-16 w-full rounded-xl skeleton-wave" />
            <div className="h-16 w-full rounded-xl skeleton-wave" />
            <div className="h-16 w-2/3 rounded-xl skeleton-wave" />
          </>
        ) : rows.length > 0 ? (
          rows.map((tx) => (
            <TransactionRow key={tx.hash} tx={tx} walletFull={walletFull} />
          ))
        ) : (
          <div className="text-sm text-muted-foreground">
            No transactions recorded on tracked chains yet
          </div>
        )}
      </div>
    </div>
  );
});
