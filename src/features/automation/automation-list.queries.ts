import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { automationService } from "@/automation/automation.service";
import { automationSunsetService } from "@/automation/automation-sunset.service";
import type { AutomationsListParams } from "@/automation/contracts";
import { type LoopStatus, readTotal } from "@/automation/utils/loop-rows";

/** The Loops page's status chips; `all` is no status filter. */
export type AutomationListFilter = "all" | LoopStatus;

export interface AutomationListPageParams {
  filter: AutomationListFilter;
  search: string;
  page: number;
}

/**
 * Keys for the list-page reads. Every key sits under `["automations"]`, so a
 * Loop mutation that invalidates that prefix refreshes them all. The shapes
 * are the ones the inline literals used.
 */
export const automationListKeys = {
  /** Prefix of every automations key, for invalidating them all. */
  all: () => ["automations"] as const,
  /**
   * Per-status totals for the Loops chips (one `limit: 1` list read per
   * status). Not `["automations","counts"]`: that key belonged to
   * `GET /automations/counts`, a different read with a different shape.
   */
  statusTotals: () => ["automations", "counts", "by-status"] as const,
  metrics: () => ["automations", "metrics"] as const,
  list: (params: AutomationListPageParams) =>
    ["automations", "list", params] as const,
  sunset: (automationId: string | undefined) =>
    ["automations", automationId, "settings", "sunset"] as const,
  home: (status: "active" | "paused") =>
    ["automations", "home", status] as const,
};

const SOFT = { retry: false, refetchOnWindowFocus: false } as const;

export const automationListQueries = {
  /** Org-wide aggregate for the Loops header. */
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
