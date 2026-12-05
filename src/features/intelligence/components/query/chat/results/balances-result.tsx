import { ChainLogo } from "@/components/common";

import { StructuredRowsTable } from "./structured-rows-table";
import type {
  StructuredColumns,
  StructuredResultRow,
} from "@/features/intelligence/types/query";
import { createStructuredRowKey } from "@/features/intelligence/utils/query/row-cells";
import {
  asDisplayText,
  asNumber,
  formatUsdValue,
} from "@/features/intelligence/utils/result-format";

interface BalancesResultProps {
  rows: StructuredResultRow[];
  columns: StructuredColumns;
  /** Shown when a row carries no chain column. */
  chainCoverageLabel: string;
}

export function BalancesResult({
  rows,
  columns,
  chainCoverageLabel,
}: BalancesResultProps) {
  const {
    amount: amountColumn,
    asset: assetColumn,
    usdValue: usdValueColumn,
    chain: chainColumn,
  } = columns;
  // Collapse dust: hide zero-balance rows behind a single summary line
  // instead of rendering empty cards and table rows.
  const isZeroBalanceRow = (row: StructuredResultRow) => {
    const amount = amountColumn ? asNumber(row[amountColumn]) : null;
    const usd = usdValueColumn ? asNumber(row[usdValueColumn]) : null;
    return (amount ?? 0) === 0 && (usd ?? 0) === 0;
  };
  const heldRows = rows.filter((row) => !isZeroBalanceRow(row));
  const displayRows = heldRows.length > 0 ? heldRows : rows;
  const hiddenCount = rows.length - displayRows.length;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {displayRows.slice(0, 6).map((row, index) => {
          const rowKey = createStructuredRowKey(
            row,
            [assetColumn, chainColumn, amountColumn, usdValueColumn],
            "balance"
          );
          return (
            <div
              key={rowKey}
              className="rounded-2xl border border-border/60 bg-card p-4 shadow-[0_20px_60px_-40px_color-mix(in_srgb,var(--primary)_42%,transparent)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-foreground">
                    {assetColumn
                      ? asDisplayText(row[assetColumn])
                      : `Asset ${index + 1}`}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    {chainColumn ? (
                      <>
                        <ChainLogo
                          chain={asDisplayText(row[chainColumn])}
                          size={12}
                        />
                        {asDisplayText(row[chainColumn])}
                      </>
                    ) : (
                      chainCoverageLabel
                    )}
                  </div>
                </div>
                <span className="rounded-full border border-border bg-foreground/5 px-2.5 py-1 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  Balance
                </span>
              </div>
              <div className="mt-5 text-2xl font-semibold tracking-tight text-foreground">
                {amountColumn ? asDisplayText(row[amountColumn]) : "-"}
              </div>
              <div className="mt-2 text-sm text-link">
                {usdValueColumn
                  ? formatUsdValue(row[usdValueColumn])
                  : "Value unavailable"}
              </div>
            </div>
          );
        })}
      </div>
      <StructuredRowsTable
        rows={displayRows}
        preferredColumns={[
          assetColumn ?? "",
          amountColumn ?? "",
          usdValueColumn ?? "",
          chainColumn ?? "",
        ]}
      />
      {hiddenCount > 0 ? (
        <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
          {hiddenCount} zero-balance token{hiddenCount === 1 ? "" : "s"} hidden
        </div>
      ) : null}
    </div>
  );
}
