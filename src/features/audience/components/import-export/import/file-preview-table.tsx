import { memo, useMemo } from "react";

import type { PreviewTable } from "@/audience/types/import-export";

interface FilePreviewTableProps {
  table: PreviewTable;
}

/** Compact, scrollable table preview of the uploaded file's first rows. */
export const FilePreviewTable = memo(function FilePreviewTable({
  table,
}: FilePreviewTableProps) {
  const headerCells = useMemo(
    () =>
      table.headers.map((h, i) => ({
        key: `h${i}`,
        label: h || `Column ${i + 1}`,
      })),
    [table]
  );
  const bodyRows = useMemo(
    () =>
      table.rows.map((row, r) => ({
        key: `row${r}`,
        cells: table.headers.map((_, c) => ({
          key: `r${r}c${c}`,
          val: row[c] ?? "",
        })),
      })),
    [table]
  );
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="bg-muted/60">
            {headerCells.map((c) => (
              <th
                key={c.key}
                className="whitespace-nowrap border-b border-border px-3 py-2 font-medium text-foreground"
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bodyRows.map((row) => (
            <tr key={row.key} className="even:bg-muted/20">
              {row.cells.map((cell) => (
                <td
                  key={cell.key}
                  className="max-w-[220px] truncate border-b border-border/60 px-3 py-2 font-mono text-muted-foreground"
                  title={cell.val}
                >
                  {cell.val}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
