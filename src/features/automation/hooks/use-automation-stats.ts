"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { isJsonObject } from "@/lib/utils";

import { automationService } from "@/features/automation/automation.service";
import {
  asNumber,
  asString,
  pickArray,
} from "@/features/automation/utils/coerce";
import { readGoal } from "@/features/automation/utils/conditions/goal-settings";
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
  revenue: number;
};

export type RecentEntryRow = {
  id: string;
  wallet: string;
  email: string;
  timestamp: string;
  outcome: string;
  revenue: number;
  path: string;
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

  const statsTimeSeriesQuery = useQuery({
    queryKey: ["automations", automationId, "stats", "time-series", "30days"],
    queryFn: () =>
      automationService.getStatsTimeSeries(automationId, { period: "30days" }),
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

  const statsEntriesQuery = useQuery({
    queryKey: ["automations", automationId, "stats", "entries"],
    queryFn: () =>
      automationService.listStatsEntries(automationId, { page: 1, limit: 10 }),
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
          // Entries that finished the flow. Null on a backend that predates
          // it, so the chart never passes conversions off as completions.
          completed:
            typeof rec.completed === "number" && Number.isFinite(rec.completed)
              ? rec.completed
              : null,
          conversions: asNumber(rec.conversions),
          revenue: asNumber(rec.revenue),
        };
      })
      .filter(
        (
          x
        ): x is {
          date: string;
          entries: number;
          completed: number | null;
          conversions: number;
          revenue: number;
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
          revenue: asNumber(rec.revenue),
        };
      })
      .filter((x): x is PathPerformanceRow => !!x);
    return mapped;
  }, [statsPathsQuery.data]);

  const recentRows = useMemo(() => {
    const list = pickArray((statsEntriesQuery.data as unknown) ?? []);
    const mapped = list
      .map((e) => {
        if (!isJsonObject(e)) return null;
        const rec = e as Record<string, unknown>;
        return {
          id: asString(rec.id) || asString(rec.entryId) || crypto.randomUUID(),
          wallet: asString(rec.wallet) || "-",
          email: asString(rec.email) || "-",
          timestamp: asString(rec.timestamp ?? rec.at) || "-",
          outcome: asString(rec.outcome ?? rec.status) || "entered",
          revenue: asNumber(rec.revenue),
          path: asString(rec.path) || "-",
        };
      })
      .filter((x): x is RecentEntryRow => !!x);
    return mapped;
  }, [statsEntriesQuery.data]);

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
      statsEntriesQuery,
      statsRevenueQuery,
    ].some((query) => query.isLoading || query.isFetching);

  return {
    statsOverview,
    hasGoal,
    goalLabel,
    splitTitleById,
    chartData,
    pathRows,
    recentRows,
    messageRows,
    isStatsLoading,
  };
}
