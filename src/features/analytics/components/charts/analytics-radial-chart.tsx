"use client";

import { useId, useState } from "react";
import { Cell, PolarAngleAxis, RadialBar, RadialBarChart } from "recharts";

import { ChartContainer } from "@/components/ui/chart";

import { cn } from "@/lib/utils";
import { formatCount, formatPercent } from "@/utils/number-format";

import { type ChartRow, seriesConfig } from "./chart-series";
import { hatchFill, HatchPatterns } from "./hatch";

/** The chart is a fixed square so each ring's name can sit at its start. */
const SIZE = 240;
const CENTER = SIZE / 2;
const RING = { inner: 52, outer: 118 };

/** A ring's midline: recharts gives each ring one band, centred. */
const radiusOf = (index: number, count: number) =>
  RING.inner + ((RING.outer - RING.inner) / count) * (index + 0.5);

export interface AnalyticsRadialChartProps {
  data: ChartRow[];
  labelKey: string;
  valueKey: string;
  /** The value a full ring stands for: 100 for percentages. */
  max?: number;
  /** How the figures read in the middle: a percentage or a count. */
  unit?: "count" | "percent" | "seconds";
  className?: string;
}

/** One ring per row, filled to its share of `max`. Unknown rows are left out. */
export function AnalyticsRadialChart({
  data,
  labelKey,
  valueKey,
  max,
  unit = "count",
  className,
}: AnalyticsRadialChartProps) {
  const [focus, setFocus] = useState<string | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const rings = data.flatMap((r, i) => {
    const value = r[valueKey];
    return typeof value === "number"
      ? [{ key: `s${i}`, label: String(r[labelKey] ?? ""), value }]
      : [];
  });
  const top = max ?? Math.max(1, ...rings.map((r) => r.value));
  const config = seriesConfig(
    rings.map((r) => ({ key: r.key, label: r.label }))
  );
  const shown = rings.find((r) => r.key === focus) ?? rings[0];
  const band = (RING.outer - RING.inner) / Math.max(rings.length, 1);
  return (
    <div
      className={cn(
        "flex h-[240px] w-full items-center justify-center",
        className
      )}
    >
      <div className="relative" style={{ width: SIZE, height: SIZE }}>
        <ChartContainer
          config={config}
          className="absolute inset-0 aspect-auto size-full"
        >
          <RadialBarChart
            data={rings}
            startAngle={90}
            endAngle={-180}
            innerRadius={RING.inner}
            outerRadius={RING.outer}
            barSize={Math.min(12, band - 3)}
          >
            <HatchPatterns uid={uid} keys={rings.map((r) => r.key)} />
            <PolarAngleAxis
              type="number"
              domain={[0, top]}
              tick={false}
              axisLine={false}
            />
            <RadialBar
              dataKey="value"
              background={{
                style: {
                  fill: "color-mix(in srgb, var(--muted-foreground) 15%, transparent)",
                },
              }}
              cornerRadius={6}
              isAnimationActive={false}
              onMouseEnter={(_, index) => setFocus(rings[index]?.key ?? null)}
              onMouseLeave={() => setFocus(null)}
            >
              {rings.map((r) => (
                <Cell key={r.key} fill={hatchFill(uid, r.key)} />
              ))}
            </RadialBar>
          </RadialBarChart>
        </ChartContainer>
        {shown ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 text-center"
          >
            <span className="text-muted-foreground line-clamp-2 max-w-20 text-[11px] leading-tight">
              {shown.label}
            </span>
            <span className="text-xl leading-none font-semibold tracking-tight tabular-nums">
              {unit === "percent"
                ? formatPercent(shown.value)
                : formatCount(shown.value)}
            </span>
          </div>
        ) : null}
        {/* Ring names in the open quarter, each ending where its ring starts. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          {rings.map((r, i) => (
            <span
              key={r.key}
              className="text-muted-foreground absolute flex h-3 -translate-y-1/2 items-center gap-1.5 text-xs whitespace-nowrap"
              style={{
                top: CENTER - radiusOf(i, rings.length),
                right: CENTER + 8,
              }}
            >
              <span className="max-w-28 truncate">{r.label}</span>
              <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: config[r.key]?.color }}
              />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
