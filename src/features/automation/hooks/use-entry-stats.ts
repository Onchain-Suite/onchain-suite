"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { automationService } from "@/automation/automation.service";
import {
  type EntryFilters,
  toEntryListQuery,
} from "@/automation/utils/entry-filters";
import { readEntryFacets, readEntryPage } from "@/automation/utils/entry-rows";

export const ENTRIES_PAGE_SIZE = 25;

export interface UseEntryStatsParams {
  automationId: string;
  enabled: boolean;
  filters: EntryFilters;
  page: number;
}

/**
 * One page of filtered entries plus the facet counts that label the filter
 * controls. Facets follow only the date window: they say how many contacts
 * each choice would leave, so they must not shrink as choices are made.
 */
export function useEntryStats({
  automationId,
  enabled,
  filters,
  page,
}: UseEntryStatsParams) {
  const query = useMemo(
    () => toEntryListQuery(filters, page, ENTRIES_PAGE_SIZE),
    [filters, page]
  );

  const entriesQuery = useQuery({
    queryKey: ["automations", automationId, "stats", "entries", query],
    queryFn: () => automationService.listStatsEntries(automationId, query),
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
    // Keep the last page on screen while the next filter combination loads,
    // so the table does not collapse to a spinner on every chip click.
    placeholderData: keepPreviousData,
  });

  const window = useMemo(
    () => ({
      ...(filters.from ? { from: filters.from } : {}),
      ...(filters.to ? { to: filters.to } : {}),
    }),
    [filters.from, filters.to]
  );

  const facetsQuery = useQuery({
    queryKey: ["automations", automationId, "stats", "entry-facets", window],
    queryFn: () => automationService.getStatsEntryFacets(automationId, window),
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
  });

  const entries = useMemo(
    () => readEntryPage(entriesQuery.data),
    [entriesQuery.data]
  );
  const facets = useMemo(
    () => readEntryFacets(facetsQuery.data),
    [facetsQuery.data]
  );

  return {
    entries,
    facets,
    isLoading: entriesQuery.isLoading,
    isFetching: entriesQuery.isFetching,
    isError: entriesQuery.isError,
    // A bad filter is a 400 whose message names the parameter: show it.
    errorMessage:
      entriesQuery.error instanceof Error ? entriesQuery.error.message : null,
    refetch: entriesQuery.refetch,
    facetsUnavailable: facetsQuery.isError,
  };
}
