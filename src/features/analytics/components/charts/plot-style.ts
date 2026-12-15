import { formatCount, formatPercent } from "@/utils/number-format";

import type { ChartRow } from "./chart-series";

/** How a plotted value reads on an axis and in a marker. */
export type PlotUnit = "count" | "percent" | "seconds";

/** The dashed vertical line that follows the pointer, as in the ReUI line and area blocks. */
export const PLOT_CURSOR = {
  stroke: "var(--border)",
  strokeWidth: 1,
  strokeDasharray: "3 3",
};

/** The dot under the pointer: the series colour, ringed in the card's own tone. */
export const activeDot = (color: string) => ({
  r: 4,
  fill: color,
  stroke: "var(--card)",
  strokeWidth: 2,
});

/** A value on an axis: percentages without decimals, so the labels stay narrow. */
export function formatAxisValue(
  value: unknown,
  unit: PlotUnit = "count"
): string {
  if (unit === "percent" && typeof value === "number")
    return `${Math.round(value)}%`;
  return formatPlotValue(value, unit);
}

export function formatPlotValue(
  value: unknown,
  unit: PlotUnit = "count"
): string {
  if (unit === "percent") return formatPercent(value);
  if (unit === "seconds") return `${formatCount(value, { compact: true })}s`;
  return formatCount(value, { compact: true });
}

export interface Extremes {
  high: { index: number; value: number };
  low: { index: number; value: number };
}

/**
 * The highest and lowest known point of one series, for the markers on a trend.
 * Unknown (null) points are skipped. Null when there are fewer than three known
 * points or the series is flat, where a marker would say nothing.
 */
export function seriesExtremes(rows: ChartRow[], key: string): Extremes | null {
  const known = rows.flatMap((r, index) => {
    const value = r[key];
    return typeof value === "number" ? [{ index, value }] : [];
  });
  if (known.length < 3) return null;
  const high = known.reduce((a, b) => (b.value > a.value ? b : a));
  const low = known.reduce((a, b) => (b.value < a.value ? b : a));
  return high.value === low.value ? null : { high, low };
}
