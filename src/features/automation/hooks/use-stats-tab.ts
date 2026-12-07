import { useCallback, useState } from "react";

import type { DayWindow } from "../utils/chart-window";
import { windowEmailKinds } from "../utils/entry-rows";
import type { AutomationStats } from "./use-automation-stats";
import { useEntryStats } from "./use-entry-stats";

interface PageState {
  key: string;
  page: number;
}

export interface StatsTabState {
  entryStats: ReturnType<typeof useEntryStats>;
  /** Email-type panel figures for the active window, with their scope line. */
  panel: ReturnType<typeof windowEmailKinds>;
  /** Goal columns show once a goal is set or any conversion exists. */
  showGoal: boolean;
  setPage: (page: number) => void;
  selectWindow: (window: DayWindow) => void;
  clearWindow: () => void;
}

/**
 * Wiring for the builder's Stats tab: the entries page (reset to 1 whenever a
 * filter changes), the entries query, the chart window actions and the
 * windowed email-type panel. Filters live in the URL, owned by `stats`.
 */
export function useStatsTab(stats: AutomationStats): StatsTabState {
  const {
    statsOverview: overview,
    hasGoal,
    automationId,
    enabled,
    entryFilters,
    setEntryFilters,
  } = stats;

  // The page belongs to one filter combination: change a filter and the
  // list starts again at page 1 rather than at a page that may not exist.
  const filterKey = JSON.stringify(entryFilters);
  const [pageState, setPageState] = useState<PageState>({
    key: filterKey,
    page: 1,
  });
  const page = pageState.key === filterKey ? pageState.page : 1;
  const setPage = useCallback(
    (next: number) => setPageState({ key: filterKey, page: next }),
    [filterKey]
  );

  const entryStats = useEntryStats({
    automationId,
    enabled,
    filters: entryFilters,
    page,
  });

  const selectWindow = useCallback(
    (window: DayWindow) => setEntryFilters({ ...entryFilters, ...window }),
    [entryFilters, setEntryFilters]
  );
  const clearWindow = useCallback(
    () => setEntryFilters({ ...entryFilters, from: null, to: null }),
    [entryFilters, setEntryFilters]
  );

  // With a window, the panel counts the contacts enrolled in it (the facets
  // carry that count); a backend without facets keeps the all-time figure
  // and the scope line says so.
  const panel = windowEmailKinds(
    entryFilters,
    entryStats.facets,
    overview.emailKinds
  );

  return {
    entryStats,
    panel,
    showGoal: hasGoal || overview.goalConversions > 0,
    setPage,
    selectWindow,
    clearWindow,
  };
}
