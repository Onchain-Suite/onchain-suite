"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import { memo, useMemo, useRef } from "react";

import { WalletCell } from "./wallet-cell";
import { REPORT_ROW_HEIGHT } from "@/intelligence/constants/report";
import type { IntelligenceQueryReportDataResponse } from "@/intelligence/contracts";
import { dropFormattedSiblingColumns } from "@/intelligence/utils";
import { prettifyLabel } from "@/intelligence/utils/report-format";
import {
  reportCellText,
  virtualPadding,
  walletColumnKeys,
} from "@/intelligence/utils/report-table";

interface ReportTableProps {
  report: IntelligenceQueryReportDataResponse;
}

/** Virtualized report table; wallet-typed columns render as copyable chips. */
export const ReportTable = memo(function ReportTable({
  report,
}: ReportTableProps) {
  const parentRef = useRef<HTMLDivElement | null>(null);
  const { rows } = report.table;
  const columns = useMemo(
    () => dropFormattedSiblingColumns(report.table.columns),
    [report.table.columns]
  );
  const walletColumns = useMemo(
    () => walletColumnKeys(report.columns),
    [report.columns]
  );

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => REPORT_ROW_HEIGHT,
    overscan: 12,
    // Render a sensible first window before the scroll element is measured
    // (also keeps jsdom-based tests deterministic).
    initialRect: { width: 800, height: 380 },
  });
  const items = virtualizer.getVirtualItems();
  const { top: paddingTop, bottom: paddingBottom } = virtualPadding(
    items,
    virtualizer.getTotalSize()
  );

  if (rows.length === 0 || columns.length === 0) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div ref={parentRef} className="max-h-[380px] overflow-auto">
        <table
          className="w-full text-sm"
          style={{ minWidth: `${columns.length * 140}px` }}
        >
          <thead className="sticky top-0 z-10">
            <tr className="border-b border-border bg-muted/60 text-left text-xs font-medium text-muted-foreground backdrop-blur">
              {columns.map((column) => (
                <th key={column} className="truncate px-4 py-3">
                  {prettifyLabel(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paddingTop > 0 ? (
              <tr style={{ height: paddingTop }}>
                <td colSpan={columns.length} />
              </tr>
            ) : null}
            {items.map((vi) => {
              const row = rows[vi.index];
              return (
                <tr
                  key={vi.index}
                  style={{ height: REPORT_ROW_HEIGHT }}
                  className="border-b border-border/50 transition-colors hover:bg-muted/50"
                >
                  {columns.map((column) => {
                    const text = reportCellText(row, column, walletColumns);
                    return (
                      <td key={column} className="truncate px-4 py-2">
                        {walletColumns.has(column) && text.length > 0 ? (
                          <WalletCell value={text} />
                        ) : (
                          <span title={text}>{text}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {paddingBottom > 0 ? (
              <tr style={{ height: paddingBottom }}>
                <td colSpan={columns.length} />
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
});
