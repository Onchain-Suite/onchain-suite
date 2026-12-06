import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { automationService } from "@/automation/automation.service";
import { automationSunsetService } from "@/automation/automation-sunset.service";
import type {
  AutomationsListParams,
  AutomationsStatus,
} from "@/automation/contracts";
import type { Template } from "@/automation/types";
import {
  filterByName,
  splitSearchHits,
  toTemplate,
} from "@/automation/utils/automation-list-items";
import { pickArray } from "@/automation/utils/coerce";
import { type LoopStatus, readTotal } from "@/automation/utils/loop-rows";

/** The Loops page's status chips; `all` is no status filter. */
export type AutomationListFilter = "all" | LoopStatus;

export interface AutomationListPageParams {
  filter: AutomationListFilter;
  search: string;
  page: number;
}

export interface AutomationListTabParams {
  activeTab: string;
  page: number;
  limit: number;
  q: string;
}

export interface AutomationListPage {
  items: unknown[];
  total: number;
}

/**
 * Keys for the list-page reads. Every key sits under `["automations"]`, so a
 * Loop mutation that invalidates that prefix refreshes them all. The shapes
 * are the ones the inline literals used.
 */
export const automationListKeys = {
  /** `GET /automations/counts`: `{ active, drafts, templates }`. */
  counts: () => ["automations", "counts"] as const,
  /**
   * Per-status totals for the Loops chips (one `limit: 1` list read per
   * status). Its own key under `counts`: it is a different read from
   * `GET /automations/counts` and used to share that key with a different
   * data shape.
   */
  statusTotals: () => ["automations", "counts", "by-status"] as const,
  metrics: () => ["automations", "metrics"] as const,
  list: (params: AutomationListPageParams) =>
    ["automations", "list", params] as const,
  tabList: (params: AutomationListTabParams) =>
    ["automations", "list", params] as const,
  templates: (q: string) => ["automations", "templates", { q }] as const,
  sunset: (automationId: string | undefined) =>
    ["automations", automationId, "settings", "sunset"] as const,
  home: (status: "active" | "paused") =>
    ["automations", "home", status] as const,
};

const SOFT = { retry: false, refetchOnWindowFocus: false } as const;

export const automationListQueries = {
  counts: () =>
    queryOptions({
      queryKey: automationListKeys.counts(),
      queryFn: () => automationService.getCounts(),
      ...SOFT,
    }),

  /** Org-wide aggregate; shared by the Loops header and the legacy list. */
  metrics: () =>
    queryOptions({
      queryKey: automationListKeys.metrics(),
      queryFn: () => automationService.getMetrics(),
      ...SOFT,
    }),

  /** A failed per-status read is `undefined` (unknown), never 0. */
  statusTotals: () =>
    queryOptions({
      queryKey: automationListKeys.statusTotals(),
      queryFn: async () => {
        const totalFor = (p: AutomationsListParams) =>
          automationService
            .listAutomations({ ...p, page: 1, limit: 1 })
            .then(readTotal)
            .catch(() => undefined);
        const [all, active, paused, draft] = await Promise.all([
          totalFor({}),
          totalFor({ status: "active" }),
          totalFor({ status: "paused" }),
          totalFor({ tab: "drafts" }),
        ]);
        return { all, active, paused, draft };
      },
      ...SOFT,
    }),

  /** Server-side page for the Loops view. Search ignores the status filter. */
  list: (params: AutomationListPageParams, perPage: number) =>
    queryOptions({
      queryKey: automationListKeys.list(params),
      queryFn: () => {
        const { filter, search, page } = params;
        if (search) {
          return automationService.searchAutomations({
            q: search,
            page,
            limit: perPage,
          });
        }
        const query: AutomationsListParams = { page, limit: perPage };
        if (filter === "draft") query.tab = "drafts";
        else if (filter !== "all") query.status = filter;
        return automationService.listAutomations(query);
      },
      placeholderData: keepPreviousData,
      ...SOFT,
    }),

  /** One tab of the tabbed list: drafts, or active plus paused. */
  tabList: (params: AutomationListTabParams) =>
    queryOptions({
      queryKey: automationListKeys.tabList(params),
      queryFn: async (): Promise<AutomationListPage> => {
        const { activeTab, page, limit, q } = params;
        if (activeTab === "templates") return { items: [], total: 0 };
        if (q.length > 0) {
          const hits = pickArray(
            await automationService.searchAutomations({ q, page, limit })
          );
          const items = splitSearchHits(
            hits,
            activeTab === "drafts" ? "drafts" : "active"
          );
          return { items, total: items.length };
        }
        if (activeTab === "drafts") {
          const items = pickArray(
            await automationService.listAutomations({
              tab: "drafts",
              page,
              limit,
            })
          );
          return { items, total: items.length };
        }
        const live: AutomationsStatus[] = ["active", "paused"];
        const [activeRes, pausedRes] = await Promise.all(
          live.map((status) =>
            automationService.listAutomations({ status, page, limit })
          )
        );
        const items = [...pickArray(activeRes), ...pickArray(pausedRes)];
        return { items, total: items.length };
      },
      ...SOFT,
    }),

  templates: (q: string) =>
    queryOptions({
      queryKey: automationListKeys.templates(q),
      queryFn: async (): Promise<Template[]> => {
        const mapped = pickArray(await automationService.listTemplates())
          .map(toTemplate)
          .filter((t): t is Template => !!t);
        return filterByName(mapped, q);
      },
      ...SOFT,
    }),

  /** The "stop emailing the unengaged" setting; needs an automation id. */
  sunset: (automationId: string | undefined) =>
    queryOptions({
      queryKey: automationListKeys.sunset(automationId),
      queryFn: () => automationSunsetService.get(automationId ?? ""),
      retry: false,
      staleTime: 60_000,
    }),

  /** Home's "Running on its own" and paused-Loop to-dos. */
  home: (status: "active" | "paused", limit: number) =>
    queryOptions({
      queryKey: automationListKeys.home(status),
      queryFn: () => automationService.listAutomations({ status, limit }),
      staleTime: 60_000,
    }),
};
