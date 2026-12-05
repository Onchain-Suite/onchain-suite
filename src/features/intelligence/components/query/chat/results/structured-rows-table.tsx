import { useState } from "react";

import { ROWS_PER_PAGE } from "@/features/intelligence/constants/query";
import type { StructuredResultRow } from "@/features/intelligence/types/query";
import { preferFormattedCell } from "@/features/intelligence/utils";
import {
  createStructuredRowKey,
  prettifyColumnLabel,
  selectVisibleColumns,
} from "@/features/intelligence/utils/query/row-cells";
import {
  asDisplayText,
  asIdentifierText,
} from "@/features/intelligence/utils/result-format";

/**
 * Structured result table with client-side pagination, so a large SQL result
 * (thousands of rows) does not dump into the thread at once. First five columns,
 * eight rows a page, with prev/next and a running count once there is more than
 * one page.
 */
export interface StructuredRowsTableProps {
  rows: StructuredResultRow[];
  preferredColumns?: string[];
}

export function StructuredRowsTable({
  rows,
  preferredColumns,
}: StructuredRowsTableProps) {
  const [page, setPage] = useState(0);
  const visibleColumns = selectVisibleColumns(rows, preferredColumns);

  const pageCount = Math.max(1, Math.ceil(rows.length / ROWS_PER_PAGE));
  const current = Math.min(page, pageCount - 1);
  const start = current * ROWS_PER_PAGE;
  const pageRows = rows.slice(start, start + ROWS_PER_PAGE);

  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-background/60">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border/60 text-sm">
          <thead className="bg-muted/30">
            <tr>
              {visibleColumns.map((column) => (
                <th
                  key={column}
                  className="px-4 py-3 text-left text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                >
                  {prettifyColumnLabel(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {pageRows.map((row) => {
              const rowKey = createStructuredRowKey(
                row,
                visibleColumns,
                "structured-row"
              );
              return (
                <tr key={rowKey} className="bg-background/30">
                  {visibleColumns.map((column) => (
                    <td
                      key={`${rowKey}-${column}`}
                      className="px-4 py-3 align-top text-foreground/92"
                    >
                      {column.toLowerCase().includes("hash") ||
                      column.toLowerCase().includes("address")
                        ? asIdentifierText(row[column])
                        : asDisplayText(preferFormattedCell(row, column))}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length > ROWS_PER_PAGE ? (
        <div className="flex items-center justify-between gap-3 border-t border-border/60 px-4 py-2.5 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Showing {start + 1}-{start + pageRows.length} of{" "}
            {rows.length.toLocaleString()}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage(current - 1)}
              disabled={current === 0}
              className="rounded-md border border-border/70 px-2 py-1 font-medium transition-colors enabled:hover:text-foreground disabled:opacity-40"
            >
              Prev
            </button>
            <span className="tabular-nums">
              {current + 1} / {pageCount}
            </span>
            <button
              type="button"
              onClick={() => setPage(current + 1)}
              disabled={current >= pageCount - 1}
              className="rounded-md border border-border/70 px-2 py-1 font-medium transition-colors enabled:hover:text-foreground disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
