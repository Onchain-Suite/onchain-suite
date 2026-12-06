"use client";

import { useQueries, useQuery } from "@tanstack/react-query";

import {
  type SourceData,
  type SourceId,
  sourceQuery,
} from "../analytics-sources.queries";
import type { AnalyticsPeriod } from "../contracts";

export type { SourceData, SourceId };
export { sourceQuery };

export function useAnalyticsSource<K extends SourceId>(
  id: K,
  period: AnalyticsPeriod
) {
  return useQuery(sourceQuery(id, period));
}

export interface SourcesState {
  data: Partial<SourceData>;
  loading: boolean;
  /** The first error, if any source failed. */
  error: Error | null;
}

/** Several sources at once, for charts that combine endpoints. */
export function useAnalyticsSources(
  ids: readonly SourceId[],
  period: AnalyticsPeriod
): SourcesState {
  const results = useQueries({
    queries: ids.map((id) => sourceQuery(id, period)),
  });
  const data: Partial<SourceData> = {};
  ids.forEach((id, i) => {
    const d = results[i]?.data;
    if (d !== undefined) (data as Record<string, unknown>)[id] = d;
  });
  return {
    data,
    loading: results.some((r) => r.isLoading),
    error: (results.find((r) => r.error)?.error as Error | undefined) ?? null,
  };
}
