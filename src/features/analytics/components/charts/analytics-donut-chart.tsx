"use client";

import { Cell, LabelList, Pie, PieChart } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

import { cn } from "@/lib/utils";

import { type ChartRow, seriesConfig } from "./chart-series";

const compact = new Intl.NumberFormat("en", { notation: "compact" });
const compactCount = (v: unknown) => compact.format(Number(v));

export interface AnalyticsDonutChartProps {
  data: ChartRow[];
  labelKey: string;
  valueKey: string;
  /** A donut by default; false draws a solid pie. */
  hollow?: boolean;
  className?: string;
}

/** Parts of a whole: one slice per row, labelled by `labelKey`. */
export function AnalyticsDonutChart({
  data,
  labelKey,
  valueKey,
  hollow = true,
  className,
}: AnalyticsDonutChartProps) {
  const slices = data
    .map((r, i) => ({
      key: `s${i}`,
      label: String(r[labelKey] ?? ""),
      value: Number(r[valueKey] ?? 0),
    }))
    .filter((s) => s.value > 0);
  // One slice is the whole ring: no gap or rounded ends, or a seam shows.
  const whole = slices.length < 2;
  const config = seriesConfig(
    slices.map((s) => ({ key: s.key, label: s.label }))
  );
  return (
    <ChartContainer
      config={config}
      className={cn("aspect-auto h-[240px] w-full", className)}
    >
      <PieChart>
        <ChartTooltip
          content={<ChartTooltipContent nameKey="key" hideLabel />}
        />
        <Pie
          data={slices}
          dataKey="value"
          nameKey="key"
          innerRadius={hollow ? "55%" : 0}
          outerRadius="85%"
          paddingAngle={whole ? 0 : 2}
          cornerRadius={whole ? 0 : 6}
          stroke="var(--card)"
          strokeWidth={whole ? 0 : 3}
          isAnimationActive={false}
        >
          {slices.map((s) => (
            <Cell key={s.key} fill={`var(--color-${s.key})`} />
          ))}
          <LabelList
            dataKey="value"
            stroke="none"
            fontSize={11}
            fontWeight={600}
            fill="var(--primary-foreground)"
            formatter={compactCount}
          />
        </Pie>
        <ChartLegend content={<ChartLegendContent nameKey="key" />} />
      </PieChart>
    </ChartContainer>
  );
}
