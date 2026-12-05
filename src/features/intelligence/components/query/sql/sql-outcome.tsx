import { SqlBlockchainLoader } from "../sql-blockchain-loader";
import { SqlResultsTable } from "../sql-results-table";
import { SQL_STATUS_POLL_TIMEOUT_MS } from "@/features/intelligence/constants/query";
import type { UseQueryConversionsResult } from "@/features/intelligence/hooks/use-query-conversions";
import type { UseSqlRunResult } from "@/features/intelligence/hooks/use-sql-run";

interface SqlOutcomeProps {
  sql: UseSqlRunResult;
  conversions: UseQueryConversionsResult;
  /** A chat run in flight owns the result view, so the SQL loader stays down. */
  agentPending: boolean;
  onEmail: (email: string) => void;
}

/**
 * The SQL run outcome (loader / error / empty / results table). Shown in the
 * History surface for a replayed SQL run and under the SQL editor, never
 * stacked beneath the chat thread.
 */
export function SqlOutcome({
  sql,
  conversions,
  agentPending,
  onEmail,
}: SqlOutcomeProps) {
  const {
    sqlQuery,
    queryId,
    runMutation,
    sqlStatusSettled,
    sqlRunError,
    hasRunQuery,
    status,
    statusFailureDetail,
    sqlPollTimedOut,
    statusQuery,
    retryStatusPoll,
    resultsQuery,
    summaryQuery,
    rows,
    columns,
    columnLabels,
    totalRows,
    page,
    pageCount,
    selectedRows,
    toggleAllRows,
    toggleRowSelection,
    clearSelection,
    goPrevPage,
    goNextPage,
  } = sql;
  const isSqlRunning =
    runMutation.isPending || (!agentPending && !!queryId && !sqlStatusSettled);

  return isSqlRunning ? (
    <SqlBlockchainLoader query={sqlQuery} />
  ) : sqlRunError ? (
    <div
      role="alert"
      className="rounded-xl border border-destructive/40 bg-destructive/5 px-5 py-6"
    >
      <div className="text-sm font-medium text-destructive">
        Query failed to run
      </div>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm text-foreground/90">
        {sqlRunError}
      </p>
      <p className="mt-3 text-xs text-muted-foreground">
        Fix the SQL above and run it again.
      </p>
    </div>
  ) : hasRunQuery ? (
    status === "failed" ? (
      <div
        role="alert"
        className="rounded-xl border border-destructive/40 bg-destructive/5 px-5 py-6"
      >
        <div className="text-sm font-medium text-destructive">Query failed</div>
        <p className="mt-2 whitespace-pre-wrap break-words font-mono text-sm text-foreground/90">
          {statusFailureDetail ??
            "The query failed to execute, and the backend returned no further detail."}
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          Fix the SQL above and run it again.
        </p>
      </div>
    ) : sqlPollTimedOut && status !== "completed" ? (
      <div
        role="alert"
        className="rounded-xl border border-destructive/40 bg-destructive/5 px-5 py-6"
      >
        <div className="text-sm font-medium text-destructive">
          Query timed out
        </div>
        <p className="mt-2 text-sm text-foreground/90">
          The query was still running after{" "}
          {Math.round(SQL_STATUS_POLL_TIMEOUT_MS / 1000)} seconds, so we stopped
          waiting.
          {statusQuery.error instanceof Error
            ? ` Last status check failed: ${statusQuery.error.message}`
            : ""}
        </p>
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={retryStatusPoll}
            className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted/40"
          >
            Check again
          </button>
          <span className="text-xs text-muted-foreground">
            or simplify the query and run it again.
          </span>
        </div>
      </div>
    ) : resultsQuery.isError ? (
      <div
        role="alert"
        className="rounded-xl border border-destructive/40 bg-destructive/5 px-5 py-6"
      >
        <div className="text-sm font-medium text-destructive">
          Couldn&apos;t load results
        </div>
        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-foreground/90">
          {resultsQuery.error instanceof Error
            ? resultsQuery.error.message
            : "Failed to load query results"}
        </p>
        <div className="mt-4">
          <button
            type="button"
            onClick={() => {
              resultsQuery.refetch().catch(() => undefined);
            }}
            className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted/40"
          >
            Try again
          </button>
        </div>
      </div>
    ) : rows.length === 0 && !resultsQuery.isSuccess ? (
      // Terminal status reached but the paginated results are still on their
      // way - keep the loader up rather than flashing an empty table.
      <SqlBlockchainLoader query={sqlQuery} />
    ) : rows.length === 0 ? (
      <div className="rounded-xl border border-border bg-card px-5 py-8 text-center">
        <div className="text-sm font-medium text-foreground">
          Query ran successfully - 0 rows returned
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          The SQL executed without errors but matched no rows. Adjust the
          filters and run it again.
        </p>
      </div>
    ) : (
      <SqlResultsTable
        rows={rows}
        columns={columns}
        columnLabels={columnLabels}
        selectedRows={selectedRows}
        onToggleAll={toggleAllRows}
        onToggleRow={toggleRowSelection}
        onClearSelection={clearSelection}
        totalRows={typeof totalRows === "number" ? totalRows : 0}
        winbackPotential={summaryQuery.data?.winbackPotential}
        queryId={queryId}
        status={status}
        page={page}
        pageCount={pageCount}
        onPrevPage={goPrevPage}
        onNextPage={goNextPage}
        onSaveReport={conversions.handleSaveReport}
        onCreateSegment={conversions.handleCreateSegment}
        onCreateCampaign={conversions.handleCreateCampaign}
        savePending={conversions.saveReportMutation.isPending}
        segmentPending={conversions.createSegmentMutation.isPending}
        campaignPending={conversions.createCampaignMutation.isPending}
        onEmail={onEmail}
      />
    )
  ) : null;
}
