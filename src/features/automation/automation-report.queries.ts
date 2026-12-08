import { queryOptions } from "@tanstack/react-query";

import {
  buildAutomationReport,
  fetchAutomationTimeSeries,
  fetchEmailDomainSummary,
  type ReportProgress,
} from "./automation-report.service";
import type { TimeSeriesRangeQuery } from "./contracts";

/**
 * Keys and `queryOptions` for the Stats tab's workspace-wide report. Every key
 * sits under `["reports", "automation"]`, so the Refresh button invalidates
 * the three reads with `reportKeys.all`.
 */
export const automationReportKeys = {
  all: ["reports", "automation"] as const,
  summary: (organizationId: string | null) =>
    [...automationReportKeys.all, "summary", organizationId] as const,
  emailDomains: (organizationId: string | null) =>
    [...automationReportKeys.all, "email-domains", organizationId] as const,
  timeSeries: (organizationId: string | null, range: TimeSeriesRangeQuery) =>
    [
      ...automationReportKeys.all,
      "time-series",
      organizationId,
      range,
    ] as const,
};

/** A failed report read shows its empty state; the data is cached for a minute. */
const REPORT_DEFAULTS = {
  retry: false,
  refetchOnWindowFocus: false,
  staleTime: 60_000,
} as const;

export const automationReportQueries = {
  summary: (
    organizationId: string | null,
    onProgress?: (progress: ReportProgress) => void
  ) =>
    queryOptions({
      ...REPORT_DEFAULTS,
      queryKey: automationReportKeys.summary(organizationId),
      queryFn: ({ signal }) => buildAutomationReport({ signal, onProgress }),
    }),

  emailDomains: (organizationId: string | null) =>
    queryOptions({
      ...REPORT_DEFAULTS,
      queryKey: automationReportKeys.emailDomains(organizationId),
      queryFn: ({ signal }) => fetchEmailDomainSummary({ signal }),
    }),

  timeSeries: (organizationId: string | null, range: TimeSeriesRangeQuery) =>
    queryOptions({
      ...REPORT_DEFAULTS,
      queryKey: automationReportKeys.timeSeries(organizationId, range),
      queryFn: ({ signal }) => fetchAutomationTimeSeries(range, { signal }),
    }),
};
