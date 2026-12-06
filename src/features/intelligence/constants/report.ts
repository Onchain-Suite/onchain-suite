import type { IntelligenceQueryReportChart } from "../contracts";

/** Palette for pie slices / multi-series marks (theme-aware CSS vars). */
export const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

export const CHART_DISPLAY_TYPES = ["line", "bar", "pie"] as const;

export type ChartDisplayType = IntelligenceQueryReportChart["type"];

export const CHART_TYPE_CAPTIONS: Record<ChartDisplayType, string> = {
  line: "Trend",
  bar: "Comparison",
  pie: "Share",
};

export const REPORT_ROW_HEIGHT = 41;
