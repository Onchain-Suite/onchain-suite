import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { automationService } from "@/automation/automation.service";
import type {
  EntryListQuery,
  StatsTimeSeriesParams,
} from "@/automation/contracts";

/** The entries table's date window, sent to the facets endpoint. */
export type EntryFacetsWindow = Pick<EntryListQuery, "from" | "to">;

/**
 * Keys and `queryOptions` for the Stats tab. Every key sits under
 * `["automations", id, ...]`, so a Loop mutation's `["automations"]`
 * invalidation still refreshes them. The key shapes match the inline literals
 * they replace.
 */
export const automationStatsKeys = {
  overview: (automationId: string) =>
    ["automations", automationId, "stats"] as const,
  performance: (automationId: string) =>
    ["automations", automationId, "performance"] as const,
  preview: (automationId: string) =>
    ["automations", automationId, "stats", "preview"] as const,
  timeSeries: (automationId: string, params: StatsTimeSeriesParams) =>
    ["automations", automationId, "stats", "time-series", params] as const,
  paths: (automationId: string) =>
    ["automations", automationId, "stats", "paths"] as const,
  messages: (automationId: string) =>
    ["automations", automationId, "stats", "messages"] as const,
  revenue: (automationId: string) =>
    ["automations", automationId, "stats", "revenue"] as const,
  entries: (automationId: string, query: EntryListQuery) =>
    ["automations", automationId, "stats", "entries", query] as const,
  entryFacets: (automationId: string, window: EntryFacetsWindow) =>
    ["automations", automationId, "stats", "entry-facets", window] as const,
};

/** A stats read that fails shows its empty state; retrying only delays it. */
const STATS_DEFAULTS = { retry: false } as const;

export const automationStatsQueries = {
  overview: (automationId: string) =>
    queryOptions({
      ...STATS_DEFAULTS,
      queryKey: automationStatsKeys.overview(automationId),
      queryFn: () => automationService.getStatsOverview(automationId),
    }),

  performance: (automationId: string) =>
    queryOptions({
      ...STATS_DEFAULTS,
      queryKey: automationStatsKeys.performance(automationId),
      queryFn: () => automationService.getPerformance(automationId),
    }),

  preview: (automationId: string) =>
    queryOptions({
      ...STATS_DEFAULTS,
      queryKey: automationStatsKeys.preview(automationId),
      queryFn: () => automationService.getStatsPreview(automationId),
    }),

  timeSeries: (automationId: string, params: StatsTimeSeriesParams) =>
    queryOptions({
      ...STATS_DEFAULTS,
      queryKey: automationStatsKeys.timeSeries(automationId, params),
      queryFn: () => automationService.getStatsTimeSeries(automationId, params),
    }),

  paths: (automationId: string) =>
    queryOptions({
      ...STATS_DEFAULTS,
      queryKey: automationStatsKeys.paths(automationId),
      queryFn: () => automationService.getStatsPaths(automationId),
    }),

  messages: (automationId: string) =>
    queryOptions({
      ...STATS_DEFAULTS,
      queryKey: automationStatsKeys.messages(automationId),
      queryFn: () => automationService.getMessageStats(automationId),
    }),

  revenue: (automationId: string) =>
    queryOptions({
      ...STATS_DEFAULTS,
      queryKey: automationStatsKeys.revenue(automationId),
      queryFn: () => automationService.getStatsRevenue(automationId),
    }),

  /**
   * Keeps the last page on screen while the next filter combination loads,
   * so the table does not collapse to a spinner on every chip click.
   */
  entries: (automationId: string, query: EntryListQuery) =>
    queryOptions({
      ...STATS_DEFAULTS,
      queryKey: automationStatsKeys.entries(automationId, query),
      queryFn: () => automationService.listStatsEntries(automationId, query),
      placeholderData: keepPreviousData,
    }),

  entryFacets: (automationId: string, window: EntryFacetsWindow) =>
    queryOptions({
      ...STATS_DEFAULTS,
      queryKey: automationStatsKeys.entryFacets(automationId, window),
      queryFn: () =>
        automationService.getStatsEntryFacets(automationId, window),
      placeholderData: keepPreviousData,
    }),
};
