"use client";

import { useReducedMotion } from "framer-motion";
import { useCallback, useId, useState } from "react";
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
import type { MouseHandlerDataParam } from "recharts/types/synchronisation/types";

import {
  chartIndex,
  type DayWindow,
  windowDayRange,
  windowFromIndices,
} from "@/automation/utils/chart-window";

export interface PerformancePoint {
  date: string;
  entries: number;
  completed: number;
}

export interface PerformanceChartProps {
  data: PerformancePoint[];
  selected: { from: string | null; to: string | null };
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
  const [drag, setDrag] = useState<{ anchor: number; current: number } | null>(
    null
  );

  const onMouseDown = useCallback((state: MouseHandlerDataParam) => {
    const index = chartIndex(state?.activeTooltipIndex);
    if (index !== null) setDrag({ anchor: index, current: index });
  }, []);

  const onMouseMove = useCallback((state: MouseHandlerDataParam) => {
    const index = chartIndex(state?.activeTooltipIndex);
    if (index === null) return;
    setDrag((d) => (d && d.current !== index ? { ...d, current: index } : d));
  }, []);

  const onMouseUp = useCallback(() => {
    if (!drag) return;
    setDrag(null);
    // A click is a drag that never moved: anchor === current, one day.
    const window = windowFromIndices(data, drag.anchor, drag.current);
    if (window) onSelectWindow(window);
  }, [data, drag, onSelectWindow]);

  const shaded = drag
    ? {
        first: data[Math.min(drag.anchor, drag.current)]?.date,
        last: data[Math.max(drag.anchor, drag.current)]?.date,
      }
    : windowDayRange(data, selected);

  if (data.length === 0) {
    return (
      <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-border/70 bg-muted/20 px-6 text-center">
        <div>
          <div className="text-sm font-medium text-foreground">
            No performance data yet
          </div>
          <div className="mt-2 text-sm leading-6 text-muted-foreground">
            Entries and revenue trends appear here once the automation starts
            processing users.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <p id={hintId} className="sr-only">
        Drag across the chart, or click a day, to show only the entries enrolled
        in that window. The date range above the entries table does the same
        from the keyboard.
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
            onMouseLeave={() => setDrag(null)}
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
            {/*
                Recharts' default tooltip is a white box with a light-grey
                label, unreadable in dark mode. Every other element here draws
                from theme tokens, so the tooltip does too.
              */}
            <Tooltip
              contentStyle={{
                background: "var(--popover)",
                border: "1px solid var(--border)",
                borderRadius: "0.5rem",
                color: "var(--popover-foreground)",
              }}
              labelStyle={{ color: "var(--foreground)" }}
              itemStyle={{ color: "var(--popover-foreground)" }}
              cursor={{ stroke: "var(--border)" }}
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
