"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { isJsonObject } from "@/lib/utils";

import { automationService } from "@/features/automation/automation.service";
import { useChartRange } from "@/features/automation/hooks/use-chart-range";
import { useEntryFilters } from "@/features/automation/hooks/use-entry-filters";
import {
  asNullableNumber,
  asNumber,
  asString,
  pickArray,
} from "@/features/automation/utils/coerce";
import { readGoal } from "@/features/automation/utils/conditions/goal-settings";
import { toEntryListQuery } from "@/features/automation/utils/entry-filters";
import {
  buildMessageRows,
  type MessageNodeLike,
} from "@/features/automation/utils/message-stats";
import { splitTitles } from "@/features/automation/utils/split-report";
import {
  goalName,
  readStatsOverview,
} from "@/features/automation/utils/stats-overview";

export type PathPerformanceRow = {
  path: string;
  entries: number;
  conversions: number;
  rate: number;
  revenue: number | null;
};

export type AutomationStats = ReturnType<typeof useAutomationStats>;

/**
 * Everything the automation Stats tab reads: one query per stats endpoint,
 * fetched only while the tab is open, and the rows each section renders.
 */
export function useAutomationStats({
  automationId,
  enabled,
  nodes,
  flowSettings,
}: {
  automationId: string;
  /** The Stats tab is open on a saved automation. */
  enabled: boolean;
  nodes: MessageNodeLike[];
  flowSettings: Record<string, unknown>;
}) {
  const on =
    enabled && typeof automationId === "string" && automationId.length > 0;

  const statsOverviewQuery = useQuery({
    queryKey: ["automations", automationId, "stats"],
    queryFn: () => automationService.getStatsOverview(automationId),
    enabled: on,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const statsPerformanceQuery = useQuery({
    queryKey: ["automations", automationId, "performance"],
    queryFn: () => automationService.getPerformance(automationId),
    enabled: on,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const statsPreviewQuery = useQuery({
    queryKey: ["automations", automationId, "stats", "preview"],
    queryFn: () => automationService.getStatsPreview(automationId),
    enabled: on,
    retry: false,
    refetchOnWindowFocus: false,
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
    queryKey: [
      "automations",
      automationId,
      "stats",
      "time-series",
      seriesParams,
    ],
    queryFn: () =>
      automationService.getStatsTimeSeries(automationId, seriesParams),
    enabled: on,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const statsPathsQuery = useQuery({
    queryKey: ["automations", automationId, "stats", "paths"],
    queryFn: () => automationService.getStatsPaths(automationId),
    enabled: on,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const statsMessagesQuery = useQuery({
    queryKey: ["automations", automationId, "stats", "messages"],
    queryFn: () => automationService.getMessageStats(automationId),
    enabled: on,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const statsRevenueQuery = useQuery({
    queryKey: ["automations", automationId, "stats", "revenue"],
    queryFn: () => automationService.getStatsRevenue(automationId),
    enabled: on,
    retry: false,
    refetchOnWindowFocus: false,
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
      .filter(
        (
          x
        ): x is {
          date: string;
          entries: number;
          completed: number;
          conversions: number;
          revenue: number | null;
        } => !!x
      );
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
