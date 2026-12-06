import type { ChartDisplayType } from "../constants/report";
import type { IntelligenceQueryReportChart } from "../contracts";
import { prettifyLabel } from "./report-format";

export interface ResolvedChartKeys {
  xKey: string;
  yKey: string;
  labelKey: string;
  valueKey: string;
}

export interface ReportChartConfig {
  [key: string]: { label: string; color?: string };
}

/** Unknown suggested chart types fall back to a line chart. */
export const initialDisplayType = (
  chart: Pick<IntelligenceQueryReportChart, "type">
): ChartDisplayType =>
  chart.type === "bar" || chart.type === "pie" ? chart.type : "line";

/**
 * Axis charts need x/y; pie needs label/value - each falls back to the other
 * pair so any suggested chart can render as any display type. Missing keys
 * resolve to "" (the chart then renders nothing).
 */
export const resolveChartKeys = (
  chart: Pick<
    IntelligenceQueryReportChart,
    "xKey" | "yKey" | "labelKey" | "valueKey"
  >
): ResolvedChartKeys => ({
  xKey: chart.xKey ?? chart.labelKey ?? "",
  yKey: chart.yKey ?? chart.valueKey ?? "",
  labelKey: chart.labelKey ?? chart.xKey ?? "",
  valueKey: chart.valueKey ?? chart.yKey ?? "",
});

/** True when the display type has every key it needs to draw. */
export const canRenderChart = (
  displayType: ChartDisplayType,
  keys: ResolvedChartKeys
): boolean =>
  displayType === "pie"
    ? Boolean(keys.labelKey && keys.valueKey)
    : Boolean(keys.xKey && keys.yKey);

export const buildChartConfig = (
  displayType: ChartDisplayType,
  keys: ResolvedChartKeys
): ReportChartConfig =>
  displayType === "pie"
    ? { [keys.valueKey]: { label: prettifyLabel(keys.valueKey || "value") } }
    : {
        [keys.yKey]: {
          label: prettifyLabel(keys.yKey || "value"),
          color: "var(--chart-1)",
        },
      };
