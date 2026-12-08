import { request } from "./automation-http";
import type {
  AutomationRevenueStats,
  EntryListQuery,
  FlowAnalytics,
  MessageNodeStats,
  StatsTimeSeriesParams,
} from "./contracts";

export const automationStatsService = {
  getStatsOverview(automationId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/automations/${automationId}/stats` },
      orgId
    );
  },

  /** Per-node funnel (reached / completed / dropped) + overall enrolled → completed. */
  getFlowAnalytics(automationId: string, orgId?: string) {
    return request<FlowAnalytics>(
      { method: "GET", url: `/automations/${automationId}/flow-analytics` },
      orgId
    );
  },

  /**
   * Per-message delivery counts keyed by node. Read it through
   * `readMessageStatsPayload`: older backends send a bare array or
   * `{ messages }` without the `engagementAvailable` flag.
   */
  getMessageStats(
    automationId: string,
    orgId?: string,
    options?: { signal?: AbortSignal }
  ) {
    return request<
      | MessageNodeStats[]
      | {
          messages: MessageNodeStats[];
          /** False when delivered / opened / clicked are not tracked. */
          engagementAvailable?: boolean;
        }
    >(
      {
        method: "GET",
        url: `/automations/${automationId}/stats/messages`,
        signal: options?.signal,
      },
      orgId
    );
  },

  getStatsPreview(automationId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/automations/${automationId}/stats/preview` },
      orgId
    );
  },

  /**
   * `emailKind` / `event` / `eventScope` narrow the series on a backend that
   * supports them (onchain-backend #1115); an older one ignores them and the
   * chart shows every entry. `period` or `from`/`to` are the chart's own
   * date range (whole UTC days); the spike window only narrows the entries
   * list and is never sent here.
   */
  getStatsTimeSeries(
    automationId: string,
    params?: StatsTimeSeriesParams,
    orgId?: string
  ) {
    return request<Record<string, unknown>>(
      {
        method: "GET",
        url: `/automations/${automationId}/stats/time-series`,
        params,
      },
      orgId
    );
  },

  getStatsPaths(automationId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/automations/${automationId}/stats/paths` },
      orgId
    );
  },

  listStatsEntries(
    automationId: string,
    params?: EntryListQuery,
    orgId?: string
  ) {
    return request<Record<string, unknown>>(
      {
        method: "GET",
        url: `/automations/${automationId}/stats/entries`,
        params,
      },
      orgId,
      { keepMeta: true }
    );
  },

  /** Filter counts for the entries table. Read with `readEntryFacets`. */
  getStatsEntryFacets(
    automationId: string,
    params?: Pick<EntryListQuery, "from" | "to">,
    orgId?: string
  ) {
    return request<unknown>(
      {
        method: "GET",
        url: `/automations/${automationId}/stats/entry-facets`,
        params,
      },
      orgId
    );
  },

  getStatsEntryDetails(automationId: string, entryId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      {
        method: "GET",
        url: `/automations/${automationId}/stats/entries/${entryId}`,
      },
      orgId
    );
  },

  getStatsRevenue(automationId: string, orgId?: string) {
    return request<AutomationRevenueStats>(
      { method: "GET", url: `/automations/${automationId}/stats/revenue` },
      orgId
    );
  },

  getPerformance(automationId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/automations/${automationId}/performance` },
      orgId
    );
  },
};
