"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { Node } from "reactflow";

import { isJsonObject } from "@/lib/utils";

import { automationService } from "@/features/automation/automation.service";
import {
  asNumber,
  asString,
  pickArray,
} from "@/features/automation/utils/coerce";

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

/**
 * Everything the Stats tab reads: the overview numbers, the time series, the
 * paths, the recent entries and the per-message counts, each fetched only
 * while the tab is open (`active`). Moved out of the builder component so the
 * report can grow without growing it.
 */
export function useAutomationStats({
  automationId,
  active,
  nodes,
}: {
  automationId: string;
  /** True while the Stats tab of a saved automation is showing. */
  active: boolean;
  /** The canvas steps, joined to their per-message counts. */
  nodes: Node[];
}) {
  const statsOverviewQuery = useQuery({
    queryKey: ["automations", automationId, "stats"],
    queryFn: () => automationService.getStatsOverview(automationId),
    enabled:
      active && typeof automationId === "string" && automationId.length > 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const statsPerformanceQuery = useQuery({
    queryKey: ["automations", automationId, "performance"],
    queryFn: () => automationService.getPerformance(automationId),
    enabled:
      active && typeof automationId === "string" && automationId.length > 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const statsPreviewQuery = useQuery({
    queryKey: ["automations", automationId, "stats", "preview"],
    queryFn: () => automationService.getStatsPreview(automationId),
    enabled:
      active && typeof automationId === "string" && automationId.length > 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const statsTimeSeriesQuery = useQuery({
    queryKey: ["automations", automationId, "stats", "time-series", "30days"],
    queryFn: () =>
      automationService.getStatsTimeSeries(automationId, { period: "30days" }),
    enabled:
      active && typeof automationId === "string" && automationId.length > 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const statsPathsQuery = useQuery({
    queryKey: ["automations", automationId, "stats", "paths"],
    queryFn: () => automationService.getStatsPaths(automationId),
    enabled:
      active && typeof automationId === "string" && automationId.length > 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const statsEntriesQuery = useQuery({
    queryKey: ["automations", automationId, "stats", "entries"],
    queryFn: () =>
      automationService.listStatsEntries(automationId, { page: 1, limit: 10 }),
    enabled:
      active && typeof automationId === "string" && automationId.length > 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const statsMessagesQuery = useQuery({
    queryKey: ["automations", automationId, "stats", "messages"],
    queryFn: () => automationService.getMessageStats(automationId),
    enabled:
      active && typeof automationId === "string" && automationId.length > 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const statsRevenueQuery = useQuery({
    queryKey: ["automations", automationId, "stats", "revenue"],
    queryFn: () => automationService.getStatsRevenue(automationId),
    enabled:
      active && typeof automationId === "string" && automationId.length > 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const statsOverview =
    statsOverviewQuery.data ??
    statsPerformanceQuery.data ??
    statsPreviewQuery.data ??
    {};
  const statsEntries = asNumber(
    (statsOverview as Record<string, unknown>).entries
  );
  // Double-opt-in confirmation emails sent for this flow's source form(s):
  // pending contacts that become entries once they confirm. Folded into the
  // Entries card so this view matches the list row and header tile.
  const statsOptInEmails = asNumber(
    (statsOverview as Record<string, unknown>).optInEmailsSent
  );
  const statsConversions = asNumber(
    (statsOverview as Record<string, unknown>).conversions
  );
  // The "Completed" card showed CONVERSION rate, so a flow whose every
  // enrolment finished still read 0% unless it also converted. They are
  // different measures: an enrolment COMPLETES when it reaches the end of its
  // flow, and CONVERTS when it hits the flow's configured goal event.
  const statsCompletionRate = asNumber(
    (statsOverview as Record<string, unknown>).completionRate
  );
  const statsConvRate =
    asNumber((statsOverview as Record<string, unknown>).conversionRate) ||
    (statsEntries > 0
      ? Math.round((statsConversions / statsEntries) * 1000) / 10
      : 0);

  const chartData = useMemo(() => {
    const list = pickArray((statsTimeSeriesQuery.data as unknown) ?? []);
    const mapped = list
      .map((r) => {
        if (!isJsonObject(r)) return null;
        const rec = r as Record<string, unknown>;
        return {
          date: asString(rec.date) || asString(rec.at) || "-",
          entries: asNumber(rec.entries),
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

  // "Messages in this flow" is the flow's send steps, each joined to its
  // per-message delivery counts from the backend (keyed by node id). A node with
  // no counts yet carries nulls, which the table renders as "-".
  const messageRows = useMemo(() => {
    const sendTypes = new Set([
      "send_email",
      "email",
      "send_inapp",
      "inapp",
      "dispatch_campaign",
    ]);
    const counts = new Map<
      string,
      { sent: number; delivered: number; opened: number; clicked: number }
    >();
    const raw = (statsMessagesQuery.data as { messages?: unknown } | undefined)
      ?.messages;
    if (Array.isArray(raw)) {
      for (const m of raw) {
        if (!isJsonObject(m)) continue;
        const nodeId = asString((m as Record<string, unknown>).nodeId);
        if (!nodeId) continue;
        counts.set(nodeId, {
          sent: asNumber((m as Record<string, unknown>).sent),
          delivered: asNumber((m as Record<string, unknown>).delivered),
          opened: asNumber((m as Record<string, unknown>).opened),
          clicked: asNumber((m as Record<string, unknown>).clicked),
        });
      }
    }
    return nodes
      .filter((n) => typeof n.type === "string" && sendTypes.has(n.type))
      .map((n) => {
        const data = isJsonObject(n.data)
          ? (n.data as Record<string, unknown>)
          : {};
        const channel =
          n.type === "send_email" || n.type === "email"
            ? "Email"
            : n.type === "dispatch_campaign"
              ? "Campaign"
              : "In-app push";
        const title =
          asString(data.subject) ||
          asString(data.title) ||
          asString(data.label) ||
          channel;
        return { id: n.id, title, channel, counts: counts.get(n.id) ?? null };
      });
  }, [nodes, statsMessagesQuery.data]);

  // In-app read receipts are not wired yet, so only email sends get real
  // delivered/opened/clicked numbers; the note stays while any counts are absent.
  const hasMessageCounts = useMemo(
    () => messageRows.some((row) => row.counts !== null),
    [messageRows]
  );

  const isStatsLoading =
    active &&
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
    statsEntries,
    statsOptInEmails,
    statsConversions,
    statsCompletionRate,
    statsConvRate,
    chartData,
    pathRows,
    recentRows,
    messageRows,
    hasMessageCounts,
    isStatsLoading,
  };
}
