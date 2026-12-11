"use client";

import { useId } from "react";
import { Cell, Label, LabelList, Pie, PieChart } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

import { cn } from "@/lib/utils";
import { formatCount } from "@/utils/number-format";

import { type ChartRow, seriesConfig } from "./chart-series";
import { hatchFill, hatchLegend, HatchPatterns } from "./hatch";

const compact = new Intl.NumberFormat("en", { notation: "compact" });
const compactCount = (v: unknown) => compact.format(Number(v));

export interface AnalyticsDonutChartProps {
  data: ChartRow[];
  labelKey: string;
  valueKey: string;
  /** A thin ring with the total in the middle by default; false draws a pie. */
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
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const slices = data
    .map((r, i) => ({
      key: `s${i}`,
      label: String(r[labelKey] ?? ""),
      value: Number(r[valueKey] ?? 0),
    }))
    .filter((s) => s.value > 0);
  // One slice is the whole ring: no gap or rounded ends, or a seam shows.
  const whole = slices.length < 2;
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const config = seriesConfig(
    slices.map((s) => ({ key: s.key, label: s.label }))
  );
  return (
    <ChartContainer
      config={config}
      className={cn("aspect-auto h-[240px] w-full", className)}
    >
      <PieChart>
        <HatchPatterns uid={uid} keys={slices.map((s) => s.key)} />
        <ChartTooltip
          content={<ChartTooltipContent nameKey="key" hideLabel />}
        />
        <Pie
          data={slices}
          dataKey="value"
          nameKey="key"
          innerRadius={hollow ? "70%" : "22%"}
          outerRadius="92%"
          paddingAngle={whole ? 0 : 1}
          cornerRadius={whole ? 0 : 4}
          stroke="var(--card)"
          strokeWidth={whole ? 0 : 2}
          isAnimationActive={false}
        >
          {slices.map((s) => (
            <Cell key={s.key} fill={hatchFill(uid, s.key)} />
          ))}
          {hollow ? (
            <Label
              content={({ viewBox }) =>
                viewBox && "cx" in viewBox ? (
                  <text
                    x={viewBox.cx}
                    y={viewBox.cy}
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    <tspan
                      x={viewBox.cx}
                      y={(viewBox.cy ?? 0) - 4}
                      className="fill-foreground text-2xl font-semibold tabular-nums"
                    >
                      {formatCount(total, { compact: true })}
                    </tspan>
                    <tspan
                      x={viewBox.cx}
                      y={(viewBox.cy ?? 0) + 16}
                      className="fill-muted-foreground text-xs"
                    >
                      Total
                    </tspan>
                  </text>
                ) : null
              }
            />
          ) : (
            <LabelList
              dataKey="value"
              stroke="none"
              fontSize={11}
              fontWeight={600}
              fill="var(--primary-foreground)"
              formatter={compactCount}
            />
          )}
        </Pie>
        <ChartLegend content={hatchLegend(slices)} />
      </PieChart>
    </ChartContainer>
  );
}
