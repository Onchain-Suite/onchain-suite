/** `GET /intelligence/query/:queryId/report-data` contracts (types only). */

/** Column type inferred by the backend report layer. */
export type IntelligenceReportColumnType =
  "number" | "date" | "wallet" | "string";

/**
 * A backend-suggested visualization for a stored query. Line/bar charts carry
 * `xKey`/`yKey`; pie charts carry `labelKey`/`valueKey`. `data` is chart-ready
 * (already aggregated/sorted/bounded server-side).
 */
export interface IntelligenceQueryReportChart {
  type: "line" | "bar" | "pie";
  title: string;
  xKey?: string;
  yKey?: string;
  labelKey?: string;
  valueKey?: string;
  data: Array<Record<string, unknown>>;
}

/**
 * Summary stats for one numeric column of a stored query, over ALL stored rows
 * (the table is capped at 500). Columns with no finite values, token amounts,
 * decimals and ids get no stat (backend 2026-12-04).
 */
export interface IntelligenceQueryReportStat {
  key: string;
  /** Rows with a finite value in this column. */
  count: number;
  /** Which figure is the headline: rates/prices average, amounts sum. */
  aggregate?: "sum" | "avg";
  sum: number;
  avg: number;
  min: number;
  max: number;
}

/** One column of the report table with its inferred type. */
export interface IntelligenceReportColumn {
  key: string;
  type: IntelligenceReportColumnType;
}

/** `GET /intelligence/query/:queryId/report-data` - chart-ready report payload. */
export interface IntelligenceQueryReportDataResponse {
  queryId: string;
  generatedAt?: string;
  rowCount: number;
  columns: IntelligenceReportColumn[];
  table: { columns: string[]; rows: Array<Record<string, unknown>> };
  charts: IntelligenceQueryReportChart[];
  stats: IntelligenceQueryReportStat[];
}

export interface IntelligenceReportsListResponse {
  items: Array<Record<string, unknown>>;
  total?: number;
  page?: number;
  limit?: number;
}
