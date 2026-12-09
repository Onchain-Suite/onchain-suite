/**
 * Automation performance report - data layer.
 *
 * Assembles one org-wide view out of three sources, because no single endpoint
 * carries all of it:
 *
 *   GET /automations/metrics            → org-wide active / entries / completionRate
 *   GET /automations                    → per-automation enrolments (paged)
 *   GET /automations/{id}/stats/messages → per-automation delivered/opened/clicked
 *   GET /audience/email-domains/summary → company vs consumer email, server-classified
 *
 * Every call is sequential and rate-limit-aware: this app already caps
 * `/audience/profiles` at `limit=200`, and firing hundreds of pages at once is
 * what trips the backend's 30-requests-per-10-seconds limiter.
 */
import type { AutomationTimeSeriesPoint } from "./automation.service";
import { automationService } from "./automation.service";
import {
  fetchAllAutomations,
  fetchMessageTotals,
} from "./automation-report-fetch.service";
import type { TimeSeriesRangeQuery } from "./contracts";
import type {
  AutomationReport,
  AutomationReportRow,
} from "./types/automation-report";
import { readEmailKinds } from "./utils/email-kinds";
import { asNumber, withRateLimitRetry } from "./utils/report-fetch";
import {
  engagementRates,
  pooledEngagementRates,
  ratePercent,
} from "./utils/report-rates";
import type { EmailDomainSummary } from "@/audience";
import { audienceService } from "@/audience";

export type {
  AutomationReport,
  AutomationReportRow,
  AutomationReportTotals,
} from "./types/automation-report";

export interface ReportProgress {
  current: number;
  total: number;
}

export interface BuildAutomationReportParams {
  signal?: AbortSignal;
  onProgress?: (progress: ReportProgress) => void;
}

/**
 * The whole report. `onProgress` reports per-automation fetch progress so the
 * page can show how far along a slow org-wide fan-out is.
 */
export async function buildAutomationReport(
  options?: BuildAutomationReportParams
): Promise<AutomationReport> {
  const { signal, onProgress } = options ?? {};

  const metrics = await withRateLimitRetry(() =>
    automationService.getMetrics()
  ).catch(() => null);

  const { items, truncated } = await fetchAllAutomations(signal);

  const rows: AutomationReportRow[] = [];
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    onProgress?.({ current: index + 1, total: items.length });
    const messageTotals = await fetchMessageTotals(item.id, signal);
    rows.push({
      ...item,
      delivered: messageTotals.delivered,
      opened: messageTotals.opened,
      clicked: messageTotals.clicked,
      ...engagementRates(messageTotals),
      statsAvailable: messageTotals.available,
    });
  }

  const sum = (pick: (row: AutomationReportRow) => number) =>
    rows.reduce((acc, row) => acc + pick(row), 0);

  const captured = sum((row) => row.captured);
  const delivered = sum((row) => row.delivered);
  const opened = sum((row) => row.opened);
  const clicked = sum((row) => row.clicked);
  const activeCount = rows.filter((row) => row.status === "active").length;

  return {
    rows,
    automationsTruncated: truncated,
    totals: {
      captured,
      delivered,
      opened,
      clicked,
      ...pooledEngagementRates(rows),
      // The backend's own org-wide figure, computed over every enrolment rather
      // than only the automations on this page.
      completionRate:
        metrics && Number.isFinite(metrics.completionRate)
          ? metrics.completionRate
          : null,
      activeCount,
      totalCount: rows.length,
      runningPercent: ratePercent(activeCount, rows.length),
      entriesLast30d: metrics ? asNumber(metrics.entries) : 0,
      optInEmailsSent: metrics ? asNumber(metrics.optInEmailsSent) : 0,
      emailKinds: metrics ? readEmailKinds(metrics.emailKinds) : null,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Server-side aggregates (replace the old client-side scans)          */
/* ------------------------------------------------------------------ */

export type { AutomationTimeSeriesPoint, EmailDomainSummary };

/**
 * Org-wide daily enrolments + email engagement for the trend chart. One request
 * to `/automations/metrics/time-series`, zero-filled server-side - no per-
 * automation fan-out.
 */
export async function fetchAutomationTimeSeries(
  range: TimeSeriesRangeQuery,
  options?: { signal?: AbortSignal }
): Promise<AutomationTimeSeriesPoint[]> {
  const res = await automationService.getMetricsTimeSeries(range, {
    signal: options?.signal,
  });
  return Array.isArray(res?.series) ? res.series : [];
}

/**
 * Company-vs-consumer email domain counts. One grouped query server-side,
 * replacing the old scan that paged up to 10,000 contacts into the browser.
 */
export async function fetchEmailDomainSummary(options?: {
  signal?: AbortSignal;
}): Promise<EmailDomainSummary> {
  return audienceService.getEmailDomainSummary({ signal: options?.signal });
}
