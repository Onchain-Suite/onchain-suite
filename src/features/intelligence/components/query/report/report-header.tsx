"use client";

import { memo } from "react";

import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  PresentationChartLineIcon,
} from "./report-icons";

interface ReportHeaderProps {
  rowCount: number;
  compact: boolean;
  csvPending: boolean;
  onDownloadCsv: () => void;
}

export const ReportHeader = memo(function ReportHeader({
  rowCount,
  compact,
  csvPending,
  onDownloadCsv,
}: ReportHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        {!compact ? (
          <>
            <PresentationChartLineIcon
              className="h-4 w-4 text-primary"
              aria-hidden="true"
            />
            <span className="text-sm font-medium text-foreground">Report</span>
          </>
        ) : null}
        <span className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-link">
          {rowCount.toLocaleString()} rows
        </span>
      </div>
      <button
        type="button"
        onClick={onDownloadCsv}
        disabled={csvPending}
        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/40 disabled:opacity-50"
      >
        {csvPending ? (
          <ArrowPathIcon
            className="h-3.5 w-3.5 animate-spin"
            aria-hidden="true"
          />
        ) : (
          <ArrowDownTrayIcon className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        Download CSV
      </button>
    </div>
  );
});
