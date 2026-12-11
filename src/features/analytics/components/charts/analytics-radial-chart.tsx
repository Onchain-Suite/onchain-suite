"use client";

import { useId } from "react";
import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

import { cn } from "@/lib/utils";

import { type ChartRow, seriesConfig } from "./chart-series";
import { hatchFill, hatchLegend, HatchPatterns } from "./hatch";

export interface AnalyticsRadialChartProps {
  data: ChartRow[];
  labelKey: string;
  valueKey: string;
  /** The value a full ring stands for: 100 for percentages. */
  max?: number;
  className?: string;
}

/** One ring per row, filled to its share of `max`. Unknown rows are left out. */
export function AnalyticsRadialChart({
  data,
  labelKey,
  valueKey,
  max,
  className,
}: AnalyticsRadialChartProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const rings = data.flatMap((r, i) => {
    const value = r[valueKey];
    return typeof value === "number"
      ? [{ key: `s${i}`, label: String(r[labelKey] ?? ""), value }]
      : [];
  });
  const top = max ?? Math.max(1, ...rings.map((r) => r.value));
  return (
    <ChartContainer
      config={seriesConfig(rings.map((r) => ({ key: r.key, label: r.label })))}
      className={cn("aspect-auto h-[240px] w-full", className)}
    >
      <RadialBarChart
        data={rings.map((r) => ({ ...r, fill: hatchFill(uid, r.key) }))}
        cy="44%"
        innerRadius="28%"
        outerRadius="92%"
        barSize={14}
        startAngle={90}
        endAngle={-270}
      >
        <HatchPatterns uid={uid} keys={rings.map((r) => r.key)} />
        <PolarAngleAxis type="number" domain={[0, top]} tick={false} />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent nameKey="key" hideLabel />}
        />
        <RadialBar
          dataKey="value"
          background={{
            style: {
              fill: "color-mix(in srgb, var(--muted-foreground) 15%, transparent)",
            },
          }}
          cornerRadius={6}
        />
        <ChartLegend content={hatchLegend(rings)} />
      </RadialBarChart>
    </ChartContainer>
  );
}
