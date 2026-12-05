import type {
  StructuredColumns,
  StructuredResultRow,
} from "@/features/intelligence/types/query";
import { createStructuredRowKey } from "@/features/intelligence/utils/query/row-cells";
import { asDisplayText } from "@/features/intelligence/utils/result-format";

interface GasPricesResultProps {
  rows: StructuredResultRow[];
  columns: StructuredColumns;
}

export function GasPricesResult({ rows, columns }: GasPricesResultProps) {
  const {
    chain: chainColumn,
    baseFee: baseFeeColumn,
    standardFee: standardFeeColumn,
    fastFee: fastFeeColumn,
    slowFee: slowFeeColumn,
  } = columns;
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {rows.slice(0, 6).map((row, index) => {
        const rowKey = createStructuredRowKey(
          row,
          [
            chainColumn,
            slowFeeColumn,
            standardFeeColumn,
            fastFeeColumn,
            baseFeeColumn,
          ],
          "gas"
        );
        return (
          <div
            key={rowKey}
            className="rounded-2xl border border-border/60 bg-card p-4 shadow-[0_20px_60px_-42px_color-mix(in_srgb,var(--primary)_44%,transparent)]"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-medium text-foreground">
                {chainColumn
                  ? asDisplayText(row[chainColumn])
                  : `Network ${index + 1}`}
              </div>
              <span className="rounded-full border border-border bg-foreground/5 px-2.5 py-1 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                Fees
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border/50 bg-card/60 p-3">
                <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  Slow
                </div>
                <div className="mt-2 text-lg font-semibold text-foreground">
                  {slowFeeColumn ? asDisplayText(row[slowFeeColumn]) : "-"}
                </div>
              </div>
              <div className="rounded-xl border border-border/50 bg-card/60 p-3">
                <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  Standard
                </div>
                <div className="mt-2 text-lg font-semibold text-foreground">
                  {standardFeeColumn
                    ? asDisplayText(row[standardFeeColumn])
                    : "-"}
                </div>
              </div>
              <div className="rounded-xl border border-border/50 bg-card/60 p-3">
                <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  Fast
                </div>
                <div className="mt-2 text-lg font-semibold text-foreground">
                  {fastFeeColumn ? asDisplayText(row[fastFeeColumn]) : "-"}
                </div>
              </div>
              <div className="rounded-xl border border-border/50 bg-card/60 p-3">
                <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  Base fee
                </div>
                <div className="mt-2 text-lg font-semibold text-foreground">
                  {baseFeeColumn ? asDisplayText(row[baseFeeColumn]) : "-"}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
