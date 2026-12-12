"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { automationListQueries } from "../automation-list.queries";
import { buildLoopChips } from "../utils/loops-chips";

const OVERVIEW_STALE_MS = 60_000;

/**
 * The org-wide reads around the list: the aggregate metrics for the header
 * sentence and the per-status totals for the chips. Both stand down with the
 * list (`enabled`).
 */
export function useLoopsOverview(enabled: boolean) {
  const metricsQuery = useQuery({
    ...automationListQueries.metrics(),
    enabled,
    staleTime: OVERVIEW_STALE_MS,
  });
  const countsQuery = useQuery({
    ...automationListQueries.statusTotals(),
    enabled,
    staleTime: OVERVIEW_STALE_MS,
  });
  const counts = countsQuery.data;
  const chips = useMemo(() => buildLoopChips(counts), [counts]);
  return { metrics: metricsQuery.data, counts, chips };
}
