"use client";

import { useQuery } from "@tanstack/react-query";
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
import { templatesQueries } from "@/templates";

interface TemplateListFilters {
  orgId: string | null;
  tab: TabMode;
  search: string;
  sortMode: SortMode;
  channelFilter: ChannelFilter;
}

interface UseTemplateSelectorListParams extends TemplateListFilters {
  recents: TemplateRecents;
}

export function useTemplateSelectorList({
  recents,
  ...filters
}: UseTemplateSelectorListParams) {
  const query = useQuery({
    ...templatesQueries.selectorList(filters, TEMPLATES_LIST_LIMIT),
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
