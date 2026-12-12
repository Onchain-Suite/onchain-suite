import { useIsFetching, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";

import { useOrgSwitcherContextOptional } from "@/layout/components/org-switcher-context";

import {
  automationReportKeys,
  automationReportQueries,
} from "../automation-report.queries";
import type {
  AutomationReport,
  ReportProgress,
} from "../automation-report.service";
import { REPORT_ERROR_FALLBACK } from "../constants/stats-view";
import {
  buildRateMeters,
  buildStatTiles,
  domainHint,
  type RateMeterData,
  type StatTile,
} from "../utils/stats-view";
import type { EmailDomainSummary } from "@/audience";

export interface StatsViewLoading {
  status: "loading";
}

export interface StatsViewFailed {
  status: "error";
  message: string;
  refresh: () => void;
}

export interface StatsViewReady {
  status: "ready";
  report: AutomationReport;
  domains: EmailDomainSummary | undefined;
  tiles: StatTile[];
  meters: RateMeterData[];
  isRefreshing: boolean;
  /** Per-automation read progress, only while the report is refetching. */
  progress: ReportProgress | null;
  updatedAt: Date | null;
  refresh: () => void;
}

export type StatsViewState =
  StatsViewLoading | StatsViewFailed | StatsViewReady;

const LOADING: StatsViewLoading = { status: "loading" };

/**
 * Everything the Stats tab reads: three org-scoped queries (summary, email
 * domains) plus the trend card's refetch state, the summary's fetch progress, and Refresh.
 */
export function useStatsView(): StatsViewState {
  const orgSwitcher = useOrgSwitcherContextOptional();
  const organizationId = orgSwitcher?.confirmedActiveOrgId ?? null;
  const enabled = Boolean(organizationId);

  const queryClient = useQueryClient();
  const [progress, setProgress] = useState<ReportProgress | null>(null);

  const reportQuery = useQuery({
    ...automationReportQueries.summary(organizationId, setProgress),
    enabled,
  });
  const domainQuery = useQuery({
    ...automationReportQueries.emailDomains(organizationId),
    enabled,
  });
  // The trend card fetches its own range; Refresh still spins while it reloads.
  const trendFetching = useIsFetching({
    queryKey: [...automationReportKeys.all, "time-series"],
  });

  const refresh = useCallback(() => {
    setProgress(null);
    queryClient
      .invalidateQueries({ queryKey: automationReportKeys.all })
      .catch(() => undefined);
  }, [queryClient]);

  const { dataUpdatedAt } = reportQuery;
  const updatedAt = useMemo(
    () => (dataUpdatedAt ? new Date(dataUpdatedAt) : null),
    [dataUpdatedAt]
  );

  const totals = reportQuery.data?.totals;
  const domains = domainQuery.data;
  const isDomainError = domainQuery.isError;
  const isDomainPending = domainQuery.isPending;
  const tiles = useMemo(
    () =>
      totals
        ? buildStatTiles(
            totals,
            domains,
            domainHint({
              isError: isDomainError,
              isPending: isDomainPending,
              domains,
            })
          )
        : [],
    [totals, domains, isDomainError, isDomainPending]
  );
  const meters = useMemo(
    () => (totals ? buildRateMeters(totals) : []),
    [totals]
  );

  if (!enabled || reportQuery.isPending) return LOADING;
  if (reportQuery.isError) {
    return {
      status: "error",
      message:
        reportQuery.error instanceof Error
          ? reportQuery.error.message
          : REPORT_ERROR_FALLBACK,
      refresh,
    };
  }

  return {
    status: "ready",
    report: reportQuery.data,
    domains,
    tiles,
    meters,
    isRefreshing:
      reportQuery.isFetching || domainQuery.isFetching || trendFetching > 0,
    progress: reportQuery.isFetching ? progress : null,
    updatedAt,
    refresh,
  };
}
