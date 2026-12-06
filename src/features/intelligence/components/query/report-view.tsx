"use client";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { ReportChartCard } from "./report/report-chart-card";
import { ReportHeader } from "./report/report-header";
import { ArrowPathIcon } from "./report/report-icons";
import { ReportTable } from "./report/report-table";
import { ReportStats } from "./report-stats";
import { useReportData } from "@/intelligence/hooks/use-report-data";

export interface ReportViewProps {
  queryId: string;
  /** Denser layout: smaller charts, three-up grid, no table. */
  compact?: boolean;
}

/**
 * Visual report layer for a stored agent/SQL query: backend-suggested charts,
 * stat tiles per numeric column, a wallet-aware table, plus CSV and PNG
 * export. Data comes from `GET /intelligence/query/:queryId/report-data` -
 * a pure transformation over the stored rows, so rendering it costs no
 * Alchemy credits.
 */
export function ReportView({ queryId, compact = false }: ReportViewProps) {
  const { reportQuery, csvPending, downloadCsv } = useReportData(queryId);
  const onDownloadCsv = useStableCallback(() => {
    downloadCsv().catch(() => undefined);
  });
  const report = reportQuery.data;

  if (reportQuery.isPending) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        <ArrowPathIcon className="h-4 w-4 animate-spin" aria-hidden="true" />
        Building report…
      </div>
    );
  }

  if (reportQuery.isError || !report) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
        <span className="text-sm text-muted-foreground">
          Couldn&apos;t build the report view for this result.
        </span>
        <button
          type="button"
          onClick={() => {
            reportQuery.refetch().catch(() => undefined);
          }}
          className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted/40"
        >
          Try again
        </button>
      </div>
    );
  }

  if (report.rowCount === 0) return null;

  return (
    <section aria-label="Query report" className="space-y-4">
      <ReportHeader
        rowCount={report.rowCount}
        compact={compact}
        csvPending={csvPending}
        onDownloadCsv={onDownloadCsv}
      />

      <ReportStats stats={report.stats} compact={compact} />

      {report.charts.length > 0 ? (
        <div
          className={
            compact ? "grid gap-3 md:grid-cols-2" : "grid gap-4 xl:grid-cols-2"
          }
        >
          {report.charts.map((chart) => (
            <ReportChartCard
              key={`${chart.type}-${chart.title}`}
              chart={chart}
              compact={compact}
            />
          ))}
        </div>
      ) : null}

      {!compact ? <ReportTable report={report} /> : null}
    </section>
  );
}

export default ReportView;
