"use client";

import { useCallback, useId, useState } from "react";
import { Cell, Pie, PieChart } from "recharts";

import { ChartContainer } from "@/components/ui/chart";

import { cn } from "@/lib/utils";
import { formatCount, formatRatioAsPercent } from "@/utils/number-format";

import { type ChartRow, seriesConfig } from "./chart-series";
import { hatchFill, HatchPatterns } from "./hatch";

/** Ring thickness: a thin donut, or a thick pie with a small hole. */
const INNER = { donut: 0.64, pie: 0.4 };

export interface AnalyticsDonutChartProps {
  data: ChartRow[];
  labelKey: string;
  valueKey: string;
  /** What the figures count, in the centre ("Sent"). */
  valueLabel?: string;
  /**
   * The real whole, when the backend states one. Slices can overlap (a contact
   * reachable by email and push is in both), so summing them would double-count.
   */
  total?: number | null;
  /** A thin ring by default; false draws a thick one, a pie. */
  hollow?: boolean;
  className?: string;
}

/** Parts of a whole: one slice per row, the total in the middle. */
export function AnalyticsDonutChart({
  data,
  labelKey,
  valueKey,
  valueLabel,
  total: statedTotal,
  hollow = true,
  className,
}: AnalyticsDonutChartProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  // The hovered slice by position, so the handlers never change identity.
  const [focus, setFocus] = useState<number | null>(null);
  const pointAt = useCallback(
    (_: unknown, index: number) => setFocus(index),
    []
  );
  const leave = useCallback(() => setFocus(null), []);
  const slices = data
    .map((r, i) => ({
      key: `s${i}`,
      label: String(r[labelKey] ?? ""),
      value: Number(r[valueKey] ?? 0),
    }))
    .filter((s) => s.value > 0);
  const total = statedTotal ?? slices.reduce((sum, s) => sum + s.value, 0);
  const top = slices.reduce((a, b) => (b.value > a.value ? b : a), slices[0]);
  const lit = focus === null ? undefined : slices[focus];
  // The readout: the whole at rest; the hovered slice's own count, with its
  // share of the whole beneath, while one is hovered.
  const heading = lit ? lit.label : valueLabel;
  const figure = formatCount(lit ? lit.value : total, { compact: !lit });
  const caption = lit
    ? `${formatRatioAsPercent(lit.value / total)} of ${formatCount(total)}`
    : top
      ? `${formatRatioAsPercent(top.value / total)} ${top.label}`
      : null;
  const config = seriesConfig(
    slices.map((s) => ({ key: s.key, label: s.label }))
  );
  // One slice is the whole ring: no gap or rounded ends, or a seam shows.
  const whole = slices.length < 2;
  const inner = hollow ? INNER.donut : INNER.pie;
  return (
    <div
      className={cn(
        "flex h-[240px] w-full flex-col items-center gap-3",
        className
      )}
    >
      <div className="relative aspect-square min-h-0 flex-1">
        <ChartContainer
          config={config}
          className="absolute inset-0 aspect-auto size-full"
        >
          <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <HatchPatterns uid={uid} keys={slices.map((s) => s.key)} />
            <Pie
              data={slices}
              dataKey="value"
              nameKey="key"
              startAngle={90}
              endAngle={-270}
              innerRadius={`${inner * 100}%`}
              outerRadius="88%"
              paddingAngle={whole ? 0 : 1}
              cornerRadius={whole ? 0 : 4}
              stroke="var(--card)"
              strokeWidth={whole ? 0 : 2}
              isAnimationActive={false}
              onMouseEnter={pointAt}
              onMouseLeave={leave}
            >
              {slices.map((s, i) => (
                <Cell
                  key={s.key}
                  fill={hatchFill(uid, s.key)}
                  className={cn(
                    "transition-[opacity,transform] duration-150 motion-reduce:transition-none",
                    focus !== null && focus !== i && "opacity-30"
                  )}
                  style={{
                    transformOrigin: "50% 50%",
                    transformBox: "view-box",
                    transform: focus === i ? "scale(1.04)" : undefined,
                  }}
                />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          className="text-border pointer-events-none absolute inset-0 size-full"
        >
          <circle
            cx={50}
            cy={50}
            r={50 * inner - 3.5}
            fill="none"
            stroke="currentColor"
            strokeWidth={0.6}
            strokeDasharray="0.6 1.8"
          />
        </svg>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-center"
        >
          {hollow && heading ? (
            <span className="text-muted-foreground max-w-24 truncate text-xs">
              {heading}
            </span>
          ) : null}
          <span
            className={cn(
              "leading-none font-semibold tracking-tight tabular-nums",
              hollow ? "text-3xl" : "text-xl"
            )}
          >
            {figure}
          </span>
          {hollow && caption ? (
            <span className="text-muted-foreground max-w-24 truncate text-xs tabular-nums">
              {caption}
            </span>
          ) : null}
        </div>
      </div>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs">
        {slices.map((s, i) => (
          <li
            key={s.key}
            className="flex items-center gap-1.5"
            onMouseEnter={() => setFocus(i)}
            onMouseLeave={leave}
          >
            <span
              className="size-2 rounded-[2px]"
              style={{ backgroundColor: config[s.key]?.color }}
            />
            <span>{s.label}</span>
            <span className="font-medium tabular-nums">
              {formatCount(s.value)}
            </span>
            <span className="text-muted-foreground tabular-nums">
              {formatRatioAsPercent(s.value / total)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
