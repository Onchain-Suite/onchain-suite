import { queryOptions } from "@tanstack/react-query";

import { templatesService } from "./templates.service";

/** Inputs that identify one campaign-selector template list. */
export interface SelectorListFilters {
  orgId: string | null;
  tab: "library" | "saved";
  search: string;
  sortMode: string;
  channelFilter: "email" | "inapp";
}

export const templatesKeys = {
  /** Prefix of every templates query, for invalidation after a save. */
  all: ["templates"] as const,
  selectorList: (f: SelectorListFilters) =>
    [
      "templates",
      "list",
      f.orgId,
      f.tab,
      f.search,
      f.sortMode,
      f.channelFilter,
    ] as const,
  summaryList: (orgId: string | null) =>
    ["templates", "list", "campaign-summary", orgId] as const,
};

export const templatesQueries = {
  /** The campaign template picker's list; paging/refetch stay at the call site. */
  selectorList: (f: SelectorListFilters, limit: number) =>
    queryOptions({
      queryKey: templatesKeys.selectorList(f),
      queryFn: () =>
        templatesService.list(
          {
            ...(f.search.trim().length > 0 ? { search: f.search.trim() } : {}),
            sort: f.sortMode,
            folder: f.tab === "saved" ? "saved" : undefined,
            channel: f.channelFilter,
            limit,
          },
          f.orgId ?? undefined
        ),
    }),

  /** Saved templates for the wizard summary (names); gate with `enabled`. */
  summaryList: (orgId: string | null) =>
    queryOptions({
      queryKey: templatesKeys.summaryList(orgId),
      staleTime: 5 * 60_000,
      retry: false,
      queryFn: () => templatesService.list({}, orgId ?? undefined),
    }),
};
