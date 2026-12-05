import { ChainLogo } from "@/components/common";

import type {
  StructuredColumns,
  StructuredResultRow,
} from "@/features/intelligence/types/query";
import { createStructuredRowKey } from "@/features/intelligence/utils/query/row-cells";
import {
  asDisplayText,
  asIdentifierText,
  formatTimestamp,
  formatUsdValue,
} from "@/features/intelligence/utils/result-format";

interface TransactionsResultProps {
  rows: StructuredResultRow[];
  columns: StructuredColumns;
}

export function TransactionsResult({ rows, columns }: TransactionsResultProps) {
  const {
    chain: chainColumn,
    hash: hashColumn,
    from: fromColumn,
    to: toColumn,
    time: timeColumn,
    transactionValue: transactionValueColumn,
    transactionType: transactionTypeColumn,
  } = columns;
  return (
    <div className="space-y-3">
      {rows.slice(0, 6).map((row, index) => {
        const rowKey = createStructuredRowKey(
          row,
          [hashColumn, timeColumn, fromColumn, toColumn, transactionTypeColumn],
          "transaction"
        );
        return (
          <div
            key={rowKey}
            className="rounded-2xl border border-border/60 bg-card p-4 shadow-[0_18px_60px_-42px_color-mix(in_srgb,var(--chart-2)_35%,transparent)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-link">
                  {transactionTypeColumn
                    ? asDisplayText(row[transactionTypeColumn])
                    : "Transaction"}
                </span>
                {chainColumn ? (
                  <span className="flex items-center gap-1.5 rounded-full border border-border/60 px-2.5 py-1 text-[11px] text-muted-foreground">
                    <ChainLogo
                      chain={asDisplayText(row[chainColumn])}
                      size={12}
                    />
                    {asDisplayText(row[chainColumn])}
                  </span>
                ) : null}
              </div>
              <div className="text-xs text-muted-foreground">
                {timeColumn
                  ? formatTimestamp(row[timeColumn])
                  : `Event ${index + 1}`}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <div className="font-mono text-sm text-foreground">
                {hashColumn
                  ? asIdentifierText(row[hashColumn])
                  : `Tx ${index + 1}`}
              </div>
              <div className="text-sm text-link">
                {transactionValueColumn
                  ? formatUsdValue(row[transactionValueColumn])
                  : "Value unavailable"}
              </div>
            </div>
            {(fromColumn ?? toColumn) && (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-border/50 bg-card/60 p-3">
                  <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    From
                  </div>
                  <div className="mt-2 text-sm text-foreground">
                    {fromColumn ? asIdentifierText(row[fromColumn]) : "-"}
                  </div>
                </div>
                <div className="rounded-xl border border-border/50 bg-card/60 p-3">
                  <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    To
                  </div>
                  <div className="mt-2 text-sm text-foreground">
                    {toColumn ? asIdentifierText(row[toColumn]) : "-"}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
