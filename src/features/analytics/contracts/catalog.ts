import type { ChartData, ChartKind, MetricId } from "./dashboards";
import type { AnalyticsPeriod } from "./org-analytics";

/**
 * Something a workspace sets up before a data point has anything to show.
 * Basic data points (sends, engagement, contacts) need none: they fill in from
 * campaigns, Loops and the audience on their own.
 */
export type SetupRequirement =
  "in_app_push" | "conversion_events" | "tracked_contract" | "revenue_setup";

export type MetricGroup =
  "Reach" | "Engagement" | "Conversions" | "Audience" | "On-chain";

/** One data point a chart can show. */
export interface CatalogItem {
  id: MetricId;
  label: string;
  description: string;
  group: MetricGroup;
  /** Chart types that suit it; the first is the default. */
  charts: ChartKind[];
  /** True when it follows the dashboard's period; false for a snapshot. */
  periodic: boolean;
  requires: SetupRequirement[];
  /** The part of `requires` this workspace has not set up yet. */
  missing: SetupRequirement[];
}

/** Page limits the server enforces; the app reads them rather than guessing. */
export interface DashboardLimits {
  maxCharts: number;
  maxTables: number;
  /** Rows a table card shows; Export carries the rest. */
  tableRows: number;
}

/** `GET /analytics/catalog` */
export interface Catalog {
  items: CatalogItem[];
  limits: DashboardLimits;
}

export interface ChartDataQuery {
  id: string;
  metric: MetricId;
}

export interface ChartDataResult {
  id: string;
  metric: MetricId;
  data: ChartData;
}

/** `POST /analytics/charts/data`: a page of charts in one request. */
export interface ChartDataResponse {
  period: AnalyticsPeriod;
  computedAt: string;
  charts: ChartDataResult[];
}
