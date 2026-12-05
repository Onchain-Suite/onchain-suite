"use client";

import {
  useMutation,
  type UseMutationResult,
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import {
  DEFAULT_SQL_QUERY,
  SQL_RESULTS_PAGE_SIZE,
  SQL_STATUS_POLL_INTERVAL_MS,
  SQL_STATUS_POLL_TIMEOUT_MS,
} from "@/intelligence/constants/query";
import { useSqlCopy } from "@/intelligence/hooks/use-sql-copy";
import { useSuggestionAttribution } from "@/intelligence/hooks/use-suggestion-attribution";
import {
  type IntelligenceQueryResultsResponse,
  type IntelligenceQueryRunResponse,
  type IntelligenceQueryStatusResponse,
  type IntelligenceQuerySuggestionTrackRequest,
  type IntelligenceQuerySummaryResponse,
  type IntelligenceQueryValidateResponse,
  intelligenceService,
} from "@/intelligence/intelligence.service";
import { toExecutableSql } from "@/intelligence/utils/executable-sql";
import {
  toRunColumnKeys,
  toRunColumnLabels,
  toRunRows,
} from "@/intelligence/utils/query/row-cells";
import {
  invalidQueryToast,
  toValidationIssue,
} from "@/intelligence/utils/query/sql-feedback";
import {
  isSqlPollTimedOut,
  isSqlStatusTerminal,
} from "@/intelligence/utils/query/sql-poll";

export interface UseSqlRunParams {
  initialSql?: string;
  initialQueryId?: string | null;
  activeSurface: "chat" | "sql";
}

export interface UseSqlRunResult {
  sqlQuery: string;
  setSqlQuery: (value: string) => void;
  sqlCopied: boolean;
  handleCopySql: () => void;
  queryId: string | null;
  setQueryId: (id: string | null) => void;
  hasRunQuery: boolean;
  setHasRunQuery: (value: boolean) => void;
  validateMutation: UseMutationResult<
    IntelligenceQueryValidateResponse,
    Error,
    void
  >;
  runMutation: UseMutationResult<IntelligenceQueryRunResponse, Error, void>;
  statusQuery: UseQueryResult<IntelligenceQueryStatusResponse | null>;
  resultsQuery: UseQueryResult<IntelligenceQueryResultsResponse | null>;
  summaryQuery: UseQueryResult<IntelligenceQuerySummaryResponse | null>;
  status: string;
  /** True once the run reached a terminal status or the bounded poll gave up. */
  sqlStatusSettled: boolean;
  sqlPollTimedOut: boolean;
  /** Stable. Restarts the poll clock and re-checks the status ("Check again"). */
  retryStatusPoll: () => void;
  sqlRunError: string | null;
  statusFailureDetail: string | null;
  validationIssue: string | null;
  rows: Array<Record<string, unknown>>;
  columns: string[];
  columnLabels: Map<string, string>;
  totalRows: number;
  page: number;
  pageCount: number;
  goPrevPage: () => void;
  goNextPage: () => void;
  selectedRows: string[];
  toggleRowSelection: (id: string) => void;
  toggleAllRows: () => void;
  clearSelection: () => void;
  /** Points the results at a finished agent answer (null clears the SQL view). */
  openQueryResult: (queryId: string | null) => void;
  /** Loads SQL into the editor and resets the SQL surface; stable. */
  loadSqlIntoEditor: (nextQuery: string, suggestionId?: string) => void;
  /** Fire-and-forget analytics for the suggestion behind the loaded SQL. */
  trackSuggestionInteraction: (
    payload: IntelligenceQuerySuggestionTrackRequest
  ) => Promise<void>;
}

/** When the current run's status poll began, and for which query. */
interface SqlPollState {
  queryId: string | null;
  startedAt: number;
}

/** The SQL surface: editor text, validate/run, bounded status polling, paged results. */
export function useSqlRun({
  initialSql,
  initialQueryId,
  activeSurface,
}: UseSqlRunParams): UseSqlRunResult {
  const [sqlQuery, setSqlQuery] = useState(initialSql ?? DEFAULT_SQL_QUERY);
  const [queryId, setQueryId] = useState<string | null>(initialQueryId ?? null);
  const [hasRunQuery, setHasRunQuery] = useState(Boolean(initialQueryId));
  // Bounded status polling: once the poll exceeds SQL_STATUS_POLL_TIMEOUT_MS
  // we stop and show an explicit timeout error (with a retry) in the results
  // area - a run must never end with nothing visible.
  // The timed-out state is derived (see isSqlPollTimedOut), not stored. The ref
  // only remembers when the current run's poll began.
  const sqlPollRef = useRef<SqlPollState>({
    queryId: null,
    startedAt: 0,
  });
  const [page, setPage] = useState(1);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const { setActiveSuggestionId, recordRun, trackForResult } =
    useSuggestionAttribution();
  const limit = SQL_RESULTS_PAGE_SIZE;

  const { copied: sqlCopied, copy: handleCopySql } = useSqlCopy(sqlQuery);

  // What we actually send to validate/run - leading comments stripped so the
  // backend sees a query that starts with SELECT/WITH.
  const executableSql = toExecutableSql(sqlQuery);

  const trackSuggestionInteraction = useCallback(
    (payload: IntelligenceQuerySuggestionTrackRequest) =>
      trackForResult(queryId, payload),
    [queryId, trackForResult]
  );

  const validateMutation = useMutation({
    mutationFn: async () => {
      if (executableSql.length === 0) {
        throw new Error("Write a SQL query first");
      }
      return intelligenceService.validateQuery({ query: executableSql });
    },
    onSuccess: (res) => {
      // Inline check-mark on the button signals success; surface problems
      // (invalid SQL) in the toaster instead of a standalone panel.
      if (!res.valid) toast.error(invalidQueryToast(res));
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to validate query";
      toast.error(message);
    },
  });

  const runMutation = useMutation({
    mutationFn: async () => {
      if (executableSql.length === 0) {
        throw new Error("Write a SQL query first");
      }
      return intelligenceService.runQuery({ query: executableSql });
    },
    onSuccess: (res) => {
      setQueryId(res.queryId);
      setHasRunQuery(true);
      setPage(1);
      setSelectedRows([]);
      recordRun(res.queryId);
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to run query";
      toast.error(message);
    },
  });

  // Lazily stamps the poll clock the first time a new queryId is seen. Idempotent
  // (same id returns the same stamp), so it is safe in render and in callbacks.
  const getPollStartedAt = (id: string | null): number | null => {
    if (!id) return null;
    if (sqlPollRef.current.queryId !== id) {
      sqlPollRef.current = { queryId: id, startedAt: Date.now() };
    }
    return sqlPollRef.current.startedAt;
  };

  const statusQuery = useQuery({
    queryKey: ["intelligence", "query", queryId, "status"],
    queryFn: async () =>
      queryId ? intelligenceService.getQueryStatus(queryId) : null,
    enabled: !!queryId,
    retry: false,
    refetchOnWindowFocus: false,
    refetchInterval: (q) => {
      const status = (q.state.data as { status?: string } | null)?.status;
      if (isSqlStatusTerminal(status)) return false;
      const timedOut = isSqlPollTimedOut({
        status,
        startedAt: getPollStartedAt(queryId),
        lastObservedAt: Math.max(q.state.dataUpdatedAt, q.state.errorUpdatedAt),
        timeoutMs: SQL_STATUS_POLL_TIMEOUT_MS,
      });
      // Bounded polling: give up; the render derives the timeout state.
      return timedOut ? false : SQL_STATUS_POLL_INTERVAL_MS;
    },
  });

  const { refetch: refetchStatus } = statusQuery;
  const retryStatusPoll = useCallback(() => {
    // Restart the clock; the next status result is newer than the new start, so
    // the derived timeout clears and the interval resumes.
    sqlPollRef.current = { ...sqlPollRef.current, startedAt: Date.now() };
    refetchStatus().catch(() => undefined);
  }, [refetchStatus]);

  const resultsQuery = useQuery({
    queryKey: ["intelligence", "query", queryId, "results", { page, limit }],
    queryFn: async () =>
      queryId
        ? intelligenceService.getQueryResults(queryId, { page, limit })
        : null,
    // The SQL `run` returns rows + a "completed" status inline, so don't make
    // the results fetch depend solely on the separate status poll (the backend
    // surfaces results directly; status may resolve later or not at all).
    enabled:
      !!queryId &&
      (statusQuery.data?.status === "completed" ||
        runMutation.data?.status === "completed"),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const summaryQuery = useQuery({
    queryKey: ["intelligence", "query", queryId, "summary"],
    queryFn: async () =>
      queryId ? intelligenceService.getQuerySummary(queryId) : null,
    enabled: !!queryId && statusQuery.data?.status === "completed",
    retry: false,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!queryId) return;
    setSelectedRows([]);
  }, [queryId]);

  const latestRunData = runMutation.data;
  const status = statusQuery.data?.status ?? latestRunData?.status ?? "";
  const sqlPollTimedOut = isSqlPollTimedOut({
    status,
    startedAt: getPollStartedAt(queryId),
    lastObservedAt: Math.max(
      statusQuery.dataUpdatedAt,
      statusQuery.errorUpdatedAt
    ),
    timeoutMs: SQL_STATUS_POLL_TIMEOUT_MS,
  });
  // A run is settled only at a terminal status (or once the bounded poll gave
  // up). Anything else - "running", "queued", a status endpoint that errors
  // between polls - keeps the loader up instead of a silent blank area.
  const sqlStatusSettled =
    status === "completed" || status === "failed" || sqlPollTimedOut;

  // Backend message for a rejected run (4xx/5xx, e.g. "Only SELECT queries
  // are allowed") - rendered as an explicit panel in the results area, not
  // just a toast. Scoped to the SQL surface; the chat surface reports agent
  // failures inline in the thread.
  const sqlRunError =
    activeSurface === "sql" && runMutation.isError
      ? runMutation.error instanceof Error
        ? runMutation.error.message
        : "Failed to run query"
      : null;

  // The backend's `error` field from GET /intelligence/query/{id}/status when
  // the run reaches `failed` - shown verbatim.
  const statusFailureDetail =
    typeof statusQuery.data?.error === "string" &&
    statusQuery.data.error.trim().length > 0
      ? statusQuery.data.error
      : null;

  // Inline validation feedback for the SQL editor (invalid SQL or a rejected
  // validate call) - the toast alone disappears too quickly.
  const validationIssue = toValidationIssue(
    validateMutation.isError ? validateMutation.error : null,
    validateMutation.data
  );

  const rows = useMemo(
    () => toRunRows(resultsQuery.data?.rows, latestRunData?.rows),
    [latestRunData?.rows, resultsQuery.data?.rows]
  );

  const columns = useMemo(
    () => toRunColumnKeys(latestRunData?.columns, rows),
    [latestRunData?.columns, rows]
  );

  // Map column key → friendly header label from the backend column metadata.
  const columnLabels = useMemo(
    () => toRunColumnLabels(latestRunData?.columns),
    [latestRunData?.columns]
  );

  const totalRows =
    typeof resultsQuery.data?.total === "number"
      ? resultsQuery.data.total
      : typeof latestRunData?.totalRows === "number"
        ? latestRunData.totalRows
        : 0;

  const pageCount = Math.max(1, Math.ceil(Math.max(0, totalRows) / limit));

  const toggleRowSelection = useCallback((id: string) => {
    setSelectedRows((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
    );
  }, []);

  const toggleAllRows = useCallback(() => {
    if (selectedRows.length === rows.length) {
      setSelectedRows([]);
    } else {
      setSelectedRows(rows.map((_r, i) => String(i)));
    }
  }, [rows, selectedRows.length]);

  // Stable handlers for the (memoized) results table so editor keystrokes
  // don't re-render it.
  const clearSelection = useCallback(() => setSelectedRows([]), []);
  const goPrevPage = useCallback(() => setPage((p) => Math.max(1, p - 1)), []);
  const goNextPage = useCallback(
    () => setPage((p) => Math.min(pageCount, p + 1)),
    [pageCount]
  );

  const openQueryResult = useCallback((nextQueryId: string | null) => {
    if (nextQueryId) {
      setQueryId(nextQueryId);
      setHasRunQuery(true);
      setPage(1);
      setSelectedRows([]);
    } else {
      setQueryId(null);
      setHasRunQuery(false);
    }
  }, []);

  const { reset: resetValidate } = validateMutation;
  const { reset: resetRun } = runMutation;
  const loadSqlIntoEditor = useCallback(
    (nextQuery: string, suggestionId?: string) => {
      if (suggestionId) {
        setActiveSuggestionId(suggestionId);
        intelligenceService.trackQuerySuggestion(suggestionId, {
          selected: true,
          metadata: { source: "query-helper" },
        });
      }
      setSqlQuery(nextQuery);
      setQueryId(null);
      setHasRunQuery(false);
      setPage(1);
      setSelectedRows([]);
      resetValidate();
      resetRun();
    },
    [resetValidate, resetRun, setActiveSuggestionId]
  );

  return {
    sqlQuery,
    setSqlQuery,
    sqlCopied,
    handleCopySql,
    queryId,
    setQueryId,
    hasRunQuery,
    setHasRunQuery,
    validateMutation,
    runMutation,
    statusQuery,
    resultsQuery,
    summaryQuery,
    status,
    sqlStatusSettled,
    sqlPollTimedOut,
    retryStatusPoll,
    sqlRunError,
    statusFailureDetail,
    validationIssue,
    rows,
    columns,
    columnLabels,
    totalRows,
    page,
    pageCount,
    goPrevPage,
    goNextPage,
    selectedRows,
    toggleRowSelection,
    toggleAllRows,
    clearSelection,
    openQueryResult,
    loadSqlIntoEditor,
    trackSuggestionInteraction,
  };
}
