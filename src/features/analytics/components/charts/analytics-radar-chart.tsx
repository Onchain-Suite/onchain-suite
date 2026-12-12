"use client";

import { useId } from "react";
import { PolarAngleAxis, PolarGrid, Radar, RadarChart } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

import { cn } from "@/lib/utils";

import { type ChartRow, type ChartSeries, seriesConfig } from "./chart-series";

export interface AnalyticsRadarChartProps {
  data: ChartRow[];
  categoryKey: string;
  series: ChartSeries[];
  className?: string;
}

/**
 * Several measures compared on one outline: one axis per row, one filled shape
 * per series (ReUI's gradient radar). Needs at least three axes to read as a
 * shape, which the chart picker guarantees by offering it only where it fits.
 */
export function AnalyticsRadarChart({
  data,
  categoryKey,
  series,
  className,
}: AnalyticsRadarChartProps) {
  const uid = useId().replace(/:/g, "");
  return (
    <ChartContainer
      config={seriesConfig(series)}
      className={cn("mx-auto aspect-square h-[240px] w-full", className)}
    >
      <RadarChart accessibilityLayer data={data}>
        <defs>
          <filter
            id={`${uid}-glow`}
            x="-15%"
            y="-15%"
            width="130%"
            height="130%"
          >
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          {series.map((s) => (
            <linearGradient
              key={s.key}
              id={`${uid}-${s.key}`}
              x1="0"
              y1="0"
              x2="1"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor={`var(--color-${s.key})`}
                stopOpacity={0.45}
              />
              <stop
                offset="100%"
                stopColor={`var(--color-${s.key})`}
                stopOpacity={0.1}
              />
            </linearGradient>
          ))}
        </defs>
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <PolarAngleAxis dataKey={categoryKey} tick={{ fontSize: 11 }} />
        <PolarGrid strokeDasharray="3 3" />
        {series.map((s) => (
          <Radar
            key={s.key}
            dataKey={s.key}
            fill={`url(#${uid}-${s.key})`}
            stroke={`var(--color-${s.key})`}
            strokeWidth={2.5}
            filter={`url(#${uid}-glow)`}
            dot={{
              r: 4,
              fill: "var(--card)",
              stroke: `var(--color-${s.key})`,
              strokeWidth: 2.5,
            }}
          />
        ))}
        {series.length > 1 ? (
          <ChartLegend content={<ChartLegendContent />} />
        ) : null}
      </RadarChart>
    </ChartContainer>
  );
}
