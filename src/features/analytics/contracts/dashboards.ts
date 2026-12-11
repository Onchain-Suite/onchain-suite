/**
 * Custom dashboards, saved charts and published links.
 *
 * **DRAFT CONTRACT: no backend yet.** These types are the request and response
 * shapes proposed to the backend team in `migration/analytics-api-draft.md`. Until
 * the endpoints exist, `dashboards.service.ts` keeps them in this browser
 * (localStorage) behind the same interface, so switching to the API is a
 * one-line change there.
 *
 * Proposed routes (all org-scoped via `x-org-id` unless noted):
 *   GET    /analytics/dashboards                 -> { data: DashboardSummary[] }
 *   POST   /analytics/dashboards                 -> Dashboard          (CreateDashboardBody)
 *   GET    /analytics/dashboards/:id             -> Dashboard
 *   PATCH  /analytics/dashboards/:id             -> Dashboard          (UpdateDashboardBody)
 *   POST   /analytics/dashboards/:id/duplicate   -> Dashboard
 *   DELETE /analytics/dashboards/:id             -> 204
 *   GET    /analytics/dashboards/:id/links       -> { data: PublishedLink[] }
 *   POST   /analytics/dashboards/:id/links       -> PublishedLink      (PublishBody)
 *   DELETE /analytics/links/:token               -> 204
 *   GET    /public/dashboards/:token             -> PublicDashboard    (no auth)
 *
 * The four built-in tabs (`overview`, `conversions`, `engagement`,
 * `retention`) are dashboards with those reserved ids: they always exist,
 * cannot be renamed or deleted, and their `charts` are the user's own charts
 * shown after the built-in cards.
 */

import type { AnalyticsPeriod } from "./org-analytics";

/** Card width on the 3-column grid: 1, 2 or all 3 (full). */
export type ChartSpan = 1 | 2 | 3;

/** A chart someone added: which data point, drawn how, and how wide. */
export interface ChartSpec {
  id: string;
  title: string;
  /** A data point of the catalog (`GET /analytics/catalog`). */
  metric: MetricId;
  chart: ChartKind;
  /** Order on the page is the order of the list; width is this. */
  span: ChartSpan;
}

export type ChartKind =
  | "line"
  | "area"
  | "bar"
  | "stacked"
  | "hbar"
  | "donut"
  | "pie"
  | "radar"
  | "radial"
  | "number"
  | "table";

/**
 * Every measure a chart can show. Each maps to an endpoint that exists today,
 * so a saved chart always draws real numbers.
 */
export type MetricId =
  | "reach_over_time"
  | "conversions_over_time"
  | "conversion_rate_over_time"
  | "messages_by_channel"
  | "engagement_rates"
  | "push_funnel"
  | "onchain_activity"
  | "conversions_by_event"
  | "new_contacts_by_week"
  | "reachability"
  | "lifecycle"
  | "segment_engagement"
  | "holders_by_balance"
  | "cohort_retention"
  | "campaign_performance"
  | "loops_performance";

export type BuiltInDashboardId =
  "overview" | "conversions" | "engagement" | "retention";

export interface DashboardSummary {
  id: string;
  name: string;
  builtIn: boolean;
  chartCount: number;
  createdAt: string | null;
  updatedAt: string | null;
  /**
   * Over the plan's custom dashboard limit (after a downgrade): it can be
   * viewed, exported and deleted, but not edited (`403 DASHBOARD_LOCKED`).
   */
  locked: boolean;
}

/** Custom dashboards in use against the plan's limit; -1 means unlimited. */
export interface DashboardUsage {
  used: number;
  limit: number;
}

/** `GET /analytics/dashboards`: the built-in pages first, then custom ones. */
export interface DashboardList {
  dashboards: DashboardSummary[];
  usage: DashboardUsage;
}

export interface Dashboard extends DashboardSummary {
  /** The period the dashboard opens on; viewers can change it for themselves. */
  period: AnalyticsPeriod;
  charts: ChartSpec[];
}

export interface CreateDashboardBody {
  name: string;
  charts?: ChartSpec[];
}

/** Built-in dashboards accept `charts` and `period` only. */
export interface UpdateDashboardBody {
  name?: string;
  period?: AnalyticsPeriod;
  charts?: ChartSpec[];
}

export interface PublishBody {
  /** Shown as the public page's heading. Defaults to the dashboard name. */
  title?: string;
}

/** A read-only public link to a dashboard. Revoking it stops it at once. */
export interface PublishedLink {
  token: string;
  dashboardId: string;
  title: string;
  /** Absolute URL of the public page, e.g. `https://dashboard…/d/<token>`. */
  url: string;
  createdAt: string;
  /** Distinct-session views of this link (server mode); omitted locally. */
  views?: number;
}

/** One chart of the backend `PublicDashboard` read: its spec plus the data the server computed. */
export interface PublicDashboardChart {
  spec: ChartSpec;
  data: ChartData;
}

/** One chart of `PublicDashboardView`: `data` is null in local mode; `meta` is a plain-language caption. */
export interface PublicDashboardViewChart {
  spec: ChartSpec;
  data: ChartData | null;
  meta?: string;
}

/** One plotted series of a `ChartData`. */
export interface ChartSeries {
  key: string;
  label: string;
  color?: string;
}

/**
 * `GET /public/dashboards/:token`: what an anonymous viewer gets. The server
 * computes each chart live for the token's org, so the page needs no org
 * access; it holds no contact-level rows, only the aggregates the charts draw.
 * `computedAt` is when it was computed (read time).
 */
export interface PublicDashboard {
  title: string;
  workspaceName: string;
  period: AnalyticsPeriod;
  computedAt: string;
  charts: PublicDashboardChart[];
}

/**
 * What `dashboards.service.published()` hands the public page. It mirrors the
 * backend `PublicDashboard` read, but `data` is nullable: in local (no-backend)
 * mode the charts carry no data and the page draws them live in-browser, so
 * `workspaceName` and `computedAt` are null too.
 */
export interface PublicDashboardView {
  title: string;
  /** The publishing workspace's name, for branding; null in local mode. */
  workspaceName: string | null;
  period: AnalyticsPeriod;
  /** When the server computed it, or null in local mode. */
  computedAt: string | null;
  charts: PublicDashboardViewChart[];
}

/** Chart-ready data: rows keyed by a category plus one key per series. */
export interface ChartData {
  categoryKey: string;
  rows: Array<Record<string, string | number | null>>;
  series: ChartSeries[];
  /** How values read: a count, a percentage, or seconds. */
  unit: "count" | "percent" | "seconds";
  /** The single headline number for `number` charts; null when unknown. */
  total: number | null;
  /** Why there is nothing to draw, when there is nothing. */
  emptyReason?: string;
}

/** The public read as it arrives: `workspaceName` and `computedAt` may be absent. */
export interface PublicDashboardWire extends Omit<
  PublicDashboard,
  "workspaceName" | "computedAt"
> {
  workspaceName?: string;
  computedAt?: string;
}

/** What a link publishes: the period and the chart specs. The backend computes
 *  each chart's data live at read time; no numbers are sent or stored. */
export interface PublishPayload {
  period: AnalyticsPeriod;
  charts: ChartSpec[];
}
