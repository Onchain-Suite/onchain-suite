"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

import { cn } from "@/lib/utils";

import { type ChartRow, type ChartSeries, seriesConfig } from "./chart-series";
import { renderPill, renderTrack } from "./pill-bar";

export interface AnalyticsBarChartProps {
  data: ChartRow[];
  categoryKey: string;
  series: ChartSeries[];
  stacked?: boolean;
  className?: string;
}

/**
 * A categorical bar chart - one or more series over a category axis. Pass
 * `stacked` for stacked bars (e.g. messages by channel, direct-vs-influenced
 * credit). Built on the shared `ChartContainer` + recharts.
 */
export function AnalyticsBarChart({
  data,
  categoryKey,
  series,
  stacked = false,
  className,
}: AnalyticsBarChartProps) {
  const config = seriesConfig(series);
  // A track behind each bar only reads with one series; more would overlap.
  const single = !stacked && series.length === 1;
  return (
    <ChartContainer
      config={config}
      className={cn("aspect-auto h-[240px] w-full", className)}
    >
      <BarChart
        data={data}
        margin={{ left: 4, right: 12, top: 8 }}
        barCategoryGap="30%"
      >
        <CartesianGrid
          vertical={false}
          strokeDasharray="3 3"
          stroke="var(--border)"
        />
        <XAxis
          dataKey={categoryKey}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
        />
        <YAxis tickLine={false} axisLine={false} width={40} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        {series.length > 1 ? (
          <ChartLegend content={<ChartLegendContent />} />
        ) : null}
        {series.map((s, i) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            stackId={stacked ? "stack" : undefined}
            fill={`var(--color-${s.key})`}
            maxBarSize={32}
            // Stacked bars keep square joins and round only the top.
            radius={
              stacked ? (i === series.length - 1 ? [8, 8, 0, 0] : 0) : undefined
            }
            shape={stacked ? undefined : renderPill}
            background={single ? renderTrack : undefined}
          />
        ))}
      </BarChart>
    </ChartContainer>
  );
}
