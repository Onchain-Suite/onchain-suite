"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

import { cn } from "@/lib/utils";

import { type ChartRow, type ChartSeries, seriesConfig } from "./chart-series";
import {
  activeDot,
  formatAxisValue,
  formatPlotValue,
  PLOT_CURSOR,
  type PlotUnit,
  seriesExtremes,
} from "./plot-style";

export interface AnalyticsLineChartProps {
  data: ChartRow[];
  xKey: string;
  series: ChartSeries[];
  unit?: PlotUnit;
  className?: string;
}

const MARKER_LABEL = {
  position: "top" as const,
  fontSize: 10,
  fill: "var(--muted-foreground)",
};

/** Beside the point when it sits at an edge, so its label is never clipped. */
function markerSide(
  kind: "high" | "low",
  index: number,
  count: number
): "top" | "bottom" | "left" | "right" {
  if (index <= 1) return "right";
  if (index >= count - 2) return "left";
  return kind === "high" ? "top" : "bottom";
}

/**
 * A trend over time, after ReUI's line block: a thin line, the value axis on
 * the right, a dashed cursor, and, for a single series, its high and low marked.
 */
export function AnalyticsLineChart({
  data,
  xKey,
  series,
  unit = "count",
  className,
}: AnalyticsLineChartProps) {
  const only = series.length === 1 ? series[0] : undefined;
  const extremes = only ? seriesExtremes(data, only.key) : null;
  return (
    <ChartContainer
      config={seriesConfig(series)}
      className={cn("aspect-auto h-[240px] w-full", className)}
    >
      <LineChart data={data} margin={{ left: 4, right: 4, top: 22, bottom: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey={xKey}
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          minTickGap={16}
        />
        <YAxis
          orientation="right"
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          width={44}
          tickFormatter={(v) => formatAxisValue(v, unit)}
        />
        <ChartTooltip
          cursor={PLOT_CURSOR}
          isAnimationActive={false}
          content={<ChartTooltipContent />}
        />
        {series.length > 1 ? (
          <ChartLegend content={<ChartLegendContent />} />
        ) : null}
        {series.map((s) => (
          <Line
            key={s.key}
            type="linear"
            dataKey={s.key}
            stroke={`var(--color-${s.key})`}
            strokeWidth={2}
            dot={false}
            activeDot={activeDot(`var(--color-${s.key})`)}
            connectNulls
          />
        ))}
        {only && extremes
          ? (["high", "low"] as const).map((k) => (
              <ReferenceDot
                key={k}
                x={String(data[extremes[k].index]?.[xKey])}
                y={extremes[k].value}
                r={3.5}
                fill="var(--card)"
                stroke={`var(--color-${only.key})`}
                strokeWidth={2}
                label={{
                  ...MARKER_LABEL,
                  position: markerSide(k, extremes[k].index, data.length),
                  value: `${k === "high" ? "High" : "Low"} ${formatPlotValue(extremes[k].value, unit)}`,
                }}
              />
            ))
          : null}
      </LineChart>
    </ChartContainer>
  );
}
