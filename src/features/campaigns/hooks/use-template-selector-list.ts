"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import {
  TEMPLATES_LIST_LIMIT,
  TEMPLATES_REFETCH_MS,
  TEMPLATES_UPDATED_EVENT,
} from "@/campaigns/constants/template-selector";
import type {
  ChannelFilter,
  SortMode,
  TabMode,
  TemplateRecents,
  TemplateRow,
} from "@/campaigns/types/template-selector";
import { buildTemplateRows } from "@/campaigns/utils/template-selector-rows";
import { templatesService } from "@/templates";

interface TemplateListFilters {
  orgId: string | null;
  tab: TabMode;
  search: string;
  sortMode: SortMode;
  channelFilter: ChannelFilter;
}

/**
 * The templates service has no `queryOptions` yet and sits outside this
 * feature, so the list options live next to their only reader. The key is
 * unchanged, so the cache entry is shared with any other reader of it.
 */
const templateListOptions = (f: TemplateListFilters) =>
  queryOptions({
    queryKey: [
      "templates",
      "list",
      f.orgId,
      f.tab,
      f.search,
      f.sortMode,
      f.channelFilter,
    ] as const,
    queryFn: () =>
      templatesService.list(
        {
          ...(f.search.trim().length > 0 ? { search: f.search.trim() } : {}),
          sort: f.sortMode,
          folder: f.tab === "saved" ? "saved" : undefined,
          channel: f.channelFilter,
          limit: TEMPLATES_LIST_LIMIT,
        },
        f.orgId ?? undefined
      ),
  });

interface UseTemplateSelectorListParams extends TemplateListFilters {
  recents: TemplateRecents;
}

export function useTemplateSelectorList({
  recents,
  ...filters
}: UseTemplateSelectorListParams) {
  const query = useQuery({
    ...templateListOptions(filters),
    retry: false,
    refetchOnWindowFocus: true,
    refetchInterval: TEMPLATES_REFETCH_MS,
  });

  const refetch = useStableCallback(() => {
    query.refetch().catch(() => undefined);
  });

  useEffect(() => {
    window.addEventListener(TEMPLATES_UPDATED_EVENT, refetch);
    return () => window.removeEventListener(TEMPLATES_UPDATED_EVENT, refetch);
  }, [refetch]);

  const templates = useMemo<TemplateRow[]>(
    () =>
      query.isSuccess
        ? buildTemplateRows(query.data, filters.sortMode, recents)
        : [],
    [query.data, query.isSuccess, filters.sortMode, recents]
  );

  return {
    templates,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch,
  };
}
