/**
 * The two automation charts: `GET /automations/metrics/time-series`
 * (org-wide "Enrolments & deliveries over time") and
 * `GET /automations/:id/stats/time-series` (one flow's "Performance over
 * time"). Both take the same date range, parsed by one backend module
 * (onchain-backend `stats/time-series/day-range.ts`, `src/automations/API.md`).
 */

export type AutomationTimeSeriesPeriod = "7days" | "30days" | "90days";

/**
 * The range a chart plots. `from` / `to` are UTC days (`YYYY-MM-DD`), BOTH
 * included; with `from` absent the backend plots `period` days ending at `to`
 * (default today). A malformed range is a 400, never a different chart.
 */
export interface TimeSeriesRangeQuery {
  period?: AutomationTimeSeriesPeriod;
  from?: string;
  to?: string;
}

/** Query of `GET /automations/:id/stats/time-series`. */
export interface StatsTimeSeriesParams extends TimeSeriesRangeQuery {
  emailKind?: string;
  event?: string;
  eventScope?: string;
}

/** One day of the org-wide automation trend. `date` is a UTC `YYYY-MM-DD`. */
export type AutomationTimeSeriesPoint = {
  date: string;
  entries: number;
  delivered: number;
  opened: number;
  clicked: number;
};

export type AutomationTimeSeriesResponse = {
  /** `7days` / `30days` / `90days`, or `custom` when from/to was sent. */
  period: string;
  days: number;
  /** First and last day plotted (after the backend clamps `to` to today). */
  from?: string;
  to?: string;
  series: AutomationTimeSeriesPoint[];
};
