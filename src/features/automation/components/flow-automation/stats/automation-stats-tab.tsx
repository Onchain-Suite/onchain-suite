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

import { formatRelativeTime } from "@/lib/date";

import { MessagesInFlow } from "./messages-in-flow";
import { SplitReports } from "./split-reports";
import { StatsOverviewCards } from "./stats-overview-cards";
import type { AutomationStats } from "@/features/automation/hooks/use-automation-stats";

/** The automation builder's Stats tab: headline cards, trend, entries, messages. */
export function AutomationStatsTab({
  stats,
  lastTriggered,
}: {
  stats: AutomationStats;
  lastTriggered?: string | null;
}) {
  const {
    statsOverview: overview,
    hasGoal,
    goalLabel,
    splitTitleById: splitTitles,
    chartData,
    pathRows,
    recentRows,
    messageRows,
    isStatsLoading: isLoading,
  } = stats;
  // "Completed the flow" plots completed entries. A backend that predates the
  // `completed` series sends only conversions, which are a different thing
  // (an on-chain event after a message), so that line is labelled as such.
  const hasCompleted = chartData.some((point) => point.completed !== null);
  const secondSeries = hasCompleted
    ? { key: "completed", label: "Completed the flow" }
    : { key: "conversions", label: "Converted" };
  return (
    <div className="scrollbar-sleek flex-1 overflow-y-auto bg-muted/10 p-4 sm:p-6">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <StatsOverviewCards
          overview={overview}
          hasGoal={hasGoal || overview.goalConversions > 0}
          goalLabel={goalLabel}
          lastTriggered={lastTriggered}
        />

        {/* Charts Row */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6 lg:col-span-2">
            <div className="mb-6 flex items-center justify-between gap-3">
              <h3 className="font-semibold">Performance over time</h3>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-[3px] bg-primary"
                  />
                  {secondSeries.label}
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
                      <linearGradient
                        id="colCompleted"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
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
                      <linearGradient
                        id="colEntered"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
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
                      dataKey={secondSeries.key}
                      name={secondSeries.label}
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

          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 font-semibold">Recent entries</h3>
            {recentRows.length > 0 ? (
              <div className="space-y-3">
                {recentRows.slice(0, 6).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {entry.wallet}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {entry.path}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          entry.outcome === "converted" ||
                          entry.outcome === "completed"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : entry.outcome === "exited"
                              ? "bg-muted text-muted-foreground"
                              : "bg-primary/10 text-primary"
                        }`}
                      >
                        {entry.outcome}
                      </span>
                      <span className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatRelativeTime(entry.timestamp) || "-"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-[280px] items-center justify-center rounded-2xl border border-dashed border-border/70 bg-muted/20 px-6 text-center">
                <div>
                  <div className="text-sm font-medium text-foreground">
                    No entries yet
                  </div>
                  <div className="mt-2 text-sm leading-6 text-muted-foreground">
                    Wallets appear here as they enter the flow.
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Messages in this flow */}
        <MessagesInFlow
          rows={messageRows}
          hasGoal={hasGoal || overview.goalConversions > 0}
        />

        <SplitReports
          reports={overview.splits}
          titles={splitTitles}
          hasGoal={hasGoal || overview.goalConversions > 0}
        />
        {isLoading &&
        chartData.length === 0 &&
        pathRows.length === 0 &&
        recentRows.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-6 py-4 text-sm text-muted-foreground shadow-sm">
            Loading automation stats...
          </div>
        ) : null}
      </div>
    </div>
  );
}
