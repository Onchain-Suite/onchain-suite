"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface PerformancePoint {
  date: string;
  entries: number;
  /**
   * Entries that finished the flow that day. "Completed the flow" plots this,
   * never `conversions`, which the backend now uses for goal conversions. 0
   * when the backend does not serve it yet.
   */
  completed: number;
  conversions: number;
  /** Null when unknown. */
  revenue: number | null;
}

/** Entered vs completed over the last 30 days. */
export function PerformanceChart({
  chartData,
}: {
  chartData: PerformancePoint[];
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6 lg:col-span-2">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h3 className="font-semibold">Performance over time</h3>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-[3px] bg-primary"
            />
            Completed the flow
          </span>
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-[3px] bg-primary/25"
            />
            Entered
          </span>
        </div>
      </div>
      <div className="h-[300px] w-full">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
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
                  <stop
                    offset="95%"
                    stopColor="var(--primary)"
                    stopOpacity={0}
                  />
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
                  Recharts' default tooltip is a white box with a
                  light-grey label, unreadable in dark mode, where
                  the date all but disappeared. Every other element
                  in this chart already draws from theme tokens;
                  this was the one left on library defaults, so it
                  was the one that did not follow the theme.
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
              />
              <Area
                type="monotone"
                dataKey="entries"
                name="Entered"
                stroke="var(--primary)"
                strokeOpacity={0.35}
                strokeWidth={1.5}
                fillOpacity={1}
                fill="url(#colEntered)"
              />
              <Area
                type="monotone"
                dataKey="completed"
                name="Completed the flow"
                stroke="var(--primary)"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colCompleted)"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-border/70 bg-muted/20 px-6 text-center">
            <div>
              <div className="text-sm font-medium text-foreground">
                No performance data yet
              </div>
              <div className="mt-2 text-sm leading-6 text-muted-foreground">
                Entries and revenue trends appear here once the automation
                starts processing users.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
