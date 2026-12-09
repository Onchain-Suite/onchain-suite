"use client";

import { EntriesSection } from "./entries/entries-section";
import { WindowPill } from "./entries/window-pill";
import { MessagesInFlow } from "./messages-in-flow";
import { PerformanceChartLazy } from "./performance-chart-lazy";
import { SplitReports } from "./split-reports";
import { StatsOverviewCards } from "./stats-overview-cards";
import { EmailKindsPanel } from "@/automation/components/email-kinds-panel";
import { ChartRangePicker } from "@/automation/components/report-charts/chart-range-picker";
import type { AutomationStats } from "@/automation/hooks/use-automation-stats";
import { useStatsTab } from "@/automation/hooks/use-stats-tab";

export interface AutomationStatsTabProps {
  stats: AutomationStats;
  lastTriggered?: string | null;
}

/**
 * The automation builder's Stats tab: headline cards, trend, entries,
 * messages. The entries filters and the chart's date window live in the URL
 * (`useEntryFilters`), so a filtered view can be shared as a link.
 */
export function AutomationStatsTab({
  stats,
  lastTriggered,
}: AutomationStatsTabProps) {
  const {
    statsOverview: overview,
    goalLabel,
    splitTitleById: splitTitles,
    chartData,
    pathRows,
    messageRows,
    isStatsLoading: isLoading,
    entryFilters,
    setEntryFilters,
  } = stats;
  const { entryStats, panel, showGoal, setPage, selectWindow, clearWindow } =
    useStatsTab(stats);

  return (
    <div className="scrollbar-sleek flex-1 overflow-y-auto bg-muted/10 p-4 sm:p-6">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <StatsOverviewCards
          overview={overview}
          hasGoal={showGoal}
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
            <PerformanceChartLazy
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
        <MessagesInFlow rows={messageRows} hasGoal={showGoal} />

        <SplitReports
          reports={overview.splits}
          titles={splitTitles}
          hasGoal={showGoal}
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
