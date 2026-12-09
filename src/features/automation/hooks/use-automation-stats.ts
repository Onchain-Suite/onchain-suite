"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { isJsonObject } from "@/lib/utils";

import { automationStatsQueries } from "@/automation/automation-stats.queries";
import { useChartRange } from "@/automation/hooks/use-chart-range";
import { useEntryFilters } from "@/automation/hooks/use-entry-filters";
import {
  asNullableNumber,
  asNumber,
  asString,
  pickArray,
} from "@/automation/utils/coerce";
import { readGoal } from "@/automation/utils/conditions/goal-settings";
import { toEntryListQuery } from "@/automation/utils/entry-filters";
import {
  buildMessageRows,
  type MessageNodeLike,
} from "@/automation/utils/message-stats";
import { splitTitles } from "@/automation/utils/split-report";
import { goalName, readStatsOverview } from "@/automation/utils/stats-overview";

export type PathPerformanceRow = {
  path: string;
  entries: number;
  conversions: number;
  rate: number;
  revenue: number | null;
};

export interface StatsChartPoint {
  date: string;
  entries: number;
  completed: number;
  conversions: number;
  revenue: number | null;
}

export type AutomationStats = ReturnType<typeof useAutomationStats>;

export interface UseAutomationStatsParams {
  automationId: string;
  /** The Stats tab is open on a saved automation. */
  enabled: boolean;
  nodes: MessageNodeLike[];
  flowSettings: Record<string, unknown>;
}

/**
 * Everything the automation Stats tab reads: one query per stats endpoint,
 * fetched only while the tab is open, and the rows each section renders.
 */
export function useAutomationStats({
  automationId,
  enabled,
  nodes,
  flowSettings,
}: UseAutomationStatsParams) {
  const on =
    enabled && typeof automationId === "string" && automationId.length > 0;

  const statsOverviewQuery = useQuery({
    ...automationStatsQueries.overview(automationId),
    enabled: on,
  });

  const statsPerformanceQuery = useQuery({
    ...automationStatsQueries.performance(automationId),
    enabled: on,
  });

  const statsPreviewQuery = useQuery({
    ...automationStatsQueries.preview(automationId),
    enabled: on,
  });

  // The entries-table filters live in the URL. The chart takes the email-kind
  // and event filters (a backend without them ignores them) but never the
  // date window: the window is picked ON the chart, so narrowing the chart
  // to it would erase the context the user picked it from.
  const { filters: entryFilters, setFilters: setEntryFilters } =
    useEntryFilters();
  // The chart's own date range (picked beside its title, kept in the URL).
  const { query: rangeQuery } = useChartRange();
  const seriesParams = useMemo(() => {
    const q = toEntryListQuery(entryFilters, 1, 1);
    return {
      ...rangeQuery,
      ...(q.emailKind ? { emailKind: q.emailKind } : {}),
      ...(q.event ? { event: q.event, eventScope: q.eventScope } : {}),
    };
  }, [entryFilters, rangeQuery]);

  const statsTimeSeriesQuery = useQuery({
    ...automationStatsQueries.timeSeries(automationId, seriesParams),
    enabled: on,
  });

  const statsPathsQuery = useQuery({
    ...automationStatsQueries.paths(automationId),
    enabled: on,
  });

  const statsMessagesQuery = useQuery({
    ...automationStatsQueries.messages(automationId),
    enabled: on,
  });

  const statsRevenueQuery = useQuery({
    ...automationStatsQueries.revenue(automationId),
    enabled: on,
  });

  const statsOverview = useMemo(
    () =>
      readStatsOverview(
        statsOverviewQuery.data ??
          statsPerformanceQuery.data ??
          statsPreviewQuery.data
      ),
    [
      statsOverviewQuery.data,
      statsPerformanceQuery.data,
      statsPreviewQuery.data,
    ]
  );
  const splitTitleById = useMemo(
    () => splitTitles(nodes, statsOverview.splits),
    [nodes, statsOverview.splits]
  );
  const goal = useMemo(() => readGoal(flowSettings), [flowSettings]);
  const hasGoal = goal !== null;
  const goalLabel = useMemo(
    () => (goal ? goalName(goal.condition) : null),
    [goal]
  );

  const chartData = useMemo(() => {
    const list = pickArray((statsTimeSeriesQuery.data as unknown) ?? []);
    const mapped = list
      .map((r) => {
        if (!isJsonObject(r)) return null;
        const rec = r as Record<string, unknown>;
        return {
          date: asString(rec.date) || asString(rec.at) || "-",
          entries: asNumber(rec.entries),
          // Entries that finished the flow that day. "Completed the flow"
          // plots this, never `conversions` (now goal conversions).
          completed: asNumber(rec.completed),
          conversions: asNumber(rec.conversions),
          revenue: asNullableNumber(rec.revenue),
        };
      })
      .filter((x): x is StatsChartPoint => !!x);
    return mapped;
  }, [statsTimeSeriesQuery.data]);

  const pathRows = useMemo(() => {
    const list = pickArray((statsPathsQuery.data as unknown) ?? []);
    const mapped = list
      .map((p) => {
        if (!isJsonObject(p)) return null;
        const rec = p as Record<string, unknown>;
        const rate = asNumber(rec.rate ?? rec.conversionRate);
        return {
          path: asString(rec.path) || "Path",
          entries: asNumber(rec.entries),
          conversions: asNumber(rec.conversions),
          rate,
          revenue: asNullableNumber(rec.revenue),
        };
      })
      .filter((x): x is PathPerformanceRow => !!x);
    return mapped;
  }, [statsPathsQuery.data]);

  // "Messages in this flow": the flow's send steps joined to their counts
  // (utils/message-stats.ts), rendered by stats/messages-in-flow.tsx.
  const messageRows = useMemo(
    () => buildMessageRows(nodes, statsMessagesQuery.data),
    [nodes, statsMessagesQuery.data]
  );

  const isStatsLoading =
    on &&
    [
      statsOverviewQuery,
      statsPerformanceQuery,
      statsPreviewQuery,
      statsTimeSeriesQuery,
      statsPathsQuery,
      statsRevenueQuery,
    ].some((query) => query.isLoading || query.isFetching);

  return {
    automationId,
    enabled: on,
    entryFilters,
    setEntryFilters,
    statsOverview,
    hasGoal,
    goalLabel,
    splitTitleById,
    chartData,
    pathRows,
    messageRows,
    isStatsLoading,
  };
}
