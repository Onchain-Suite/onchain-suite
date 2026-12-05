import { memo, useMemo } from "react";

import { ProposedActionCard } from "../proposed-action-card";
import { BalancesResult } from "./results/balances-result";
import { GasPricesResult } from "./results/gas-prices-result";
import { StructuredRowsTable } from "./results/structured-rows-table";
import { TokenHoldersResult } from "./results/token-holders-result";
import { TransactionsResult } from "./results/transactions-result";
import type { IntelligenceAgentStructuredResult } from "@/features/intelligence/intelligence.service";
import { toProposedAction } from "@/features/intelligence/utils/query/proposed-action";
import {
  emptyResultMessage,
  meaningfulStructuredRows,
  normalizeStructuredRows,
} from "@/features/intelligence/utils/query/result-shaping";
import { resolveStructuredColumns } from "@/features/intelligence/utils/query/structured-columns";

interface StructuredResultProps {
  result: IntelligenceAgentStructuredResult;
  chainCoverageLabel: string;
}

/** Picks the deterministic renderer for a structured agent answer, by result kind. */
export const StructuredResult = memo(function StructuredResult({
  result,
  chainCoverageLabel,
}: StructuredResultProps) {
  const action = useMemo(() => toProposedAction(result), [result]);
  const rows = useMemo(() => normalizeStructuredRows(result.rows), [result]);
  const columns = useMemo(() => resolveStructuredColumns(rows), [rows]);

  if (action) return <ProposedActionCard action={action} />;

  if (meaningfulStructuredRows(rows).length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border/60 bg-background/40 px-4 py-8 text-sm text-muted-foreground">
        {emptyResultMessage(result.kind)}
      </div>
    );
  }

  switch (result.kind) {
    case "token_holders":
      return <TokenHoldersResult rows={rows} columns={columns} />;
    case "wallet_balances":
    case "multichain_balances":
    case "historical_wallet_balances":
    case "native_token_balance":
    case "bitcoin_hd_wallet_balances":
    case "bitcoin_non_hd_wallet_balances":
    case "portfolio_value":
      return (
        <BalancesResult
          rows={rows}
          columns={columns}
          chainCoverageLabel={chainCoverageLabel}
        />
      );
    case "transactions":
    case "transaction":
    case "transaction_summary":
    case "multichain_transactions":
    case "block_transactions":
    case "bitcoin_transactions":
    case "erc20_token_transfers":
    case "log_events_by_address":
    case "log_events_by_topic":
      return <TransactionsResult rows={rows} columns={columns} />;
    case "gas_prices":
      return <GasPricesResult rows={rows} columns={columns} />;
    default:
      return <StructuredRowsTable rows={rows} />;
  }
});
