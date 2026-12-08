"use client";

import { useCallback, useState } from "react";
import type { Node } from "reactflow";

import { EntriesSection } from "./entries/entries-section";
import { WindowPill } from "./entries/window-pill";
import { MessagesInFlow } from "./messages-in-flow";
import { PerformanceChart } from "./performance-chart";
import { SplitReports } from "./split-reports";
import { StatsOverviewCards } from "./stats-overview-cards";
import { EmailKindsPanel } from "@/features/automation/components/email-kinds-panel";
import { ChartRangePicker } from "@/features/automation/components/report-charts/chart-range-picker";
import { useAutomationStats } from "@/features/automation/hooks/use-automation-stats";
import { useEntryStats } from "@/features/automation/hooks/use-entry-stats";
import type { DayWindow } from "@/features/automation/utils/chart-window";
import { windowEmailKinds } from "@/features/automation/utils/entry-rows";

/**
 * The automation builder's Stats tab: headline cards, trend, entries,
 * messages. The entries filters and the chart's date window live in the URL
 * (`useEntryFilters`), so a filtered view can be shared as a link.
 */
export function AutomationStatsTab({
  automationId: id,
  active,
  nodes,
  flowSettings,
  lastTriggered,
}: {
  automationId: string;
  /** True while the tab is showing for a saved automation. */
  active: boolean;
  nodes: Node[];
  /** The graph's settings, for the goal card. */
  flowSettings: Record<string, unknown>;
  lastTriggered?: string | null;
}) {
  const stats = useAutomationStats({
    automationId: id,
    enabled: active,
    nodes,
    flowSettings,
  });
  const {
    statsOverview: overview,
    hasGoal,
    goalLabel,
    splitTitleById: splitTitles,
    chartData,
    pathRows,
    messageRows,
    isStatsLoading: isLoading,
    automationId,
    enabled,
    entryFilters,
    setEntryFilters,
  } = stats;

  // The page belongs to one filter combination: change a filter and the
  // list starts again at page 1 rather than at a page that may not exist.
  const filterKey = JSON.stringify(entryFilters);
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 });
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
  return (
    <div className="scrollbar-sleek flex-1 overflow-y-auto bg-muted/10 p-4 sm:p-6">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <StatsOverviewCards
          overview={overview}
          hasGoal={hasGoal}
          goalLabel={goalLabel}
          lastTriggered={lastTriggered}
        />

        {/* Contacts, not entries: someone who entered three times counts
            once here, so this total can sit below Entries. */}
        <EmailKindsPanel kinds={panel.kinds} scope={panel.scope} />

        <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-semibold">Performance over time</h3>
              <ChartRangePicker />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <WindowPill window={entryFilters} onClear={clearWindow} />
              <span className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-[3px] bg-primary"
                />
                Completed the flow
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-[3px] bg-primary/25"
                />
                Entered
              </span>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <PerformanceChart
              data={chartData}
              selected={entryFilters}
              onSelectWindow={selectWindow}
            />
          </div>
        </div>

        <EntriesSection
          filters={entryFilters}
          onFiltersChange={setEntryFilters}
          facets={entryStats.facets}
          entries={entryStats.entries}
          isLoading={entryStats.isLoading}
          isFetching={entryStats.isFetching}
          isError={entryStats.isError}
          errorMessage={entryStats.errorMessage}
          onRetry={entryStats.refetch}
          onPageChange={setPage}
        />

        {/* Messages in this flow */}
        <MessagesInFlow rows={messageRows} hasGoal={hasGoal} />

        <SplitReports
          reports={overview.splits}
          titles={splitTitles}
          hasGoal={hasGoal}
        />
        {isLoading && chartData.length === 0 && pathRows.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-6 py-4 text-sm text-muted-foreground shadow-sm">
            Loading automation stats...
          </div>
        ) : null}
      </div>
    </div>
  );
}
