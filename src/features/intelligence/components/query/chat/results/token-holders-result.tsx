import type {
  StructuredColumns,
  StructuredResultRow,
} from "@/features/intelligence/types/query";
import { createStructuredRowKey } from "@/features/intelligence/utils/query/row-cells";
import {
  asIdentifierText,
  asNumber,
  formatCompactNumber,
  formatPercentValue,
  shareAsPercent,
  shareScaleOf,
} from "@/features/intelligence/utils/result-format";

interface TokenHoldersResultProps {
  rows: StructuredResultRow[];
  columns: StructuredColumns;
}

export function TokenHoldersResult({ rows, columns }: TokenHoldersResultProps) {
  const {
    holder: holderColumn,
    amount: amountColumn,
    share: shareColumn,
    chain: chainColumn,
  } = columns;
  const shareValues = rows
    .map((row) => (shareColumn ? asNumber(row[shareColumn]) : null))
    .filter((value): value is number => value !== null);
  const shareScale = shareScaleOf(shareValues);
  const maxShare = Math.max(
    ...shareValues.map((v) => shareAsPercent(v, shareScale)),
    0
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-primary/15 bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3.5 sm:px-5 sm:py-4">
        <div>
          <div className="text-sm font-medium text-foreground">
            Ranked holders
          </div>
          <div className="text-xs text-muted-foreground">
            Top holders ranked by balance
          </div>
        </div>
        <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-link">
          Top {rows.length}
        </span>
      </div>
      <div className="divide-y divide-border">
        {rows.slice(0, 8).map((row, index) => {
          const shareValue =
            shareColumn !== null ? asNumber(row[shareColumn]) : null;
          const normalizedShare =
            shareValue === null ? 0 : shareAsPercent(shareValue, shareScale);
          const width =
            normalizedShare > 0 && maxShare > 0
              ? Math.max(10, (normalizedShare / maxShare) * 100)
              : 0;
          const rowKey = createStructuredRowKey(
            row,
            [holderColumn, amountColumn, shareColumn, chainColumn],
            "holder"
          );

          return (
            <div
              key={rowKey}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 sm:px-5 sm:py-4"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-foreground/8 text-xs font-semibold text-foreground">
                {index + 1}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-foreground">
                  {holderColumn
                    ? asIdentifierText(row[holderColumn])
                    : `Holder ${index + 1}`}
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted/60">
                  <div
                    className="h-full rounded-full bg-[linear-gradient(90deg,rgba(87,115,255,0.95),rgba(88,211,255,0.9))]"
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium text-foreground">
                  {amountColumn ? formatCompactNumber(row[amountColumn]) : "-"}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {shareColumn
                    ? formatPercentValue(row[shareColumn], shareScale)
                    : "Share unavailable"}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
