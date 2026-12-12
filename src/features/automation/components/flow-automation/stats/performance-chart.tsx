"use client";

import { useReducedMotion } from "motion/react";
import { useId } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { PerformanceChartEmpty } from "./performance-chart-empty";
import {
  PERFORMANCE_HINT,
  TOOLTIP_CONTENT_STYLE,
  TOOLTIP_CURSOR,
  TOOLTIP_ITEM_STYLE,
  TOOLTIP_LABEL_STYLE,
} from "@/automation/constants/performance-chart";
import { useChartWindowDrag } from "@/automation/hooks/use-chart-window-drag";
import type { PerformancePoint } from "@/automation/types/performance-chart";
import type {
  DayWindow,
  IsDayInWindowParams,
} from "@/automation/utils/chart-window";

export type { PerformancePoint };

export interface PerformanceChartProps {
  data: PerformancePoint[];
  selected: IsDayInWindowParams;
  onSelectWindow: (window: DayWindow) => void;
}

/**
 * "Performance over time", per day. Dragging across it (or clicking one day)
 * picks a window that narrows the entries list below; the date range above
 * the list is the keyboard route to the same window.
 */
export function PerformanceChart({
  data,
  selected,
  onSelectWindow,
}: PerformanceChartProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const hintId = useId();
  const { shaded, onMouseDown, onMouseMove, onMouseUp, onMouseLeave } =
    useChartWindowDrag({ data, selected, onSelectWindow });

  if (data.length === 0) return <PerformanceChartEmpty />;

  return (
    <div className="flex h-full flex-col">
      <p id={hintId} className="sr-only">
        {PERFORMANCE_HINT}
      </p>
      <div
        className="min-h-0 flex-1 cursor-crosshair select-none"
        aria-describedby={hintId}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseLeave}
          >
            <defs>
              <linearGradient id="colCompleted" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--primary)"
                  stopOpacity={0.35}
                />
                <stop
                  offset="95%"
                  stopColor="var(--primary)"
                  stopOpacity={0.02}
                />
              </linearGradient>
              <linearGradient id="colEntered" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--primary)"
                  stopOpacity={0.12}
                />
                <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border)"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              stroke="var(--muted-foreground)"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="var(--muted-foreground)"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={TOOLTIP_CONTENT_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
              itemStyle={TOOLTIP_ITEM_STYLE}
              cursor={TOOLTIP_CURSOR}
              isAnimationActive={!reduceMotion}
            />
            {/* One day has no width on a point axis: mark it with a line. */}
            {shaded?.first && shaded.first === shaded.last ? (
              <ReferenceLine
                x={shaded.first}
                stroke="var(--primary)"
                strokeOpacity={0.6}
                strokeWidth={2}
              />
            ) : null}
            {shaded?.first && shaded.last && shaded.first !== shaded.last ? (
              <ReferenceArea
                x1={shaded.first}
                x2={shaded.last}
                fill="var(--primary)"
                fillOpacity={0.08}
                stroke="var(--primary)"
                strokeOpacity={0.4}
                ifOverflow="extendDomain"
              />
            ) : null}
            <Area
              type="monotone"
              dataKey="entries"
              name="Entered"
              stroke="var(--primary)"
              strokeOpacity={0.35}
              strokeWidth={1.5}
              fillOpacity={1}
              fill="url(#colEntered)"
              isAnimationActive={!reduceMotion}
            />
            <Area
              type="monotone"
              dataKey="completed"
              name="Completed the flow"
              stroke="var(--primary)"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colCompleted)"
              isAnimationActive={!reduceMotion}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
