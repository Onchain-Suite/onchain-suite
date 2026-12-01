"use client";

import type { Node } from "reactflow";

import { MessagesInFlow } from "./messages-in-flow";
import { PerformanceChart } from "./performance-chart";
import { RecentEntries } from "./recent-entries";
import { StatsOverviewCards } from "./stats-overview-cards";
import { useAutomationStats } from "@/features/automation/hooks/use-automation-stats";

/** The builder's Stats tab: overview, trend, recent entries and messages. */
export function AutomationStatsTab({
  automationId,
  active,
  nodes,
  lastTriggered,
}: {
  automationId: string;
  /** True while the tab is showing for a saved automation. */
  active: boolean;
  nodes: Node[];
  lastTriggered?: string | null;
}) {
  const {
    statsEntries,
    statsOptInEmails,
    statsConversions,
    statsCompletionRate,
    statsConvRate,
    chartData,
    pathRows,
    recentRows,
    messageRows,
    hasMessageCounts,
    isStatsLoading,
  } = useAutomationStats({ automationId, active, nodes });

  return (
    <div className="scrollbar-sleek flex-1 overflow-y-auto bg-muted/10 p-4 sm:p-6">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <StatsOverviewCards
          statsEntries={statsEntries}
          statsOptInEmails={statsOptInEmails}
          statsCompletionRate={statsCompletionRate}
          statsConvRate={statsConvRate}
          statsConversions={statsConversions}
          lastTriggered={lastTriggered}
        />

        {/* Charts Row */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <PerformanceChart chartData={chartData} />
          <RecentEntries recentRows={recentRows} />
        </div>

        <MessagesInFlow
          messageRows={messageRows}
          hasMessageCounts={hasMessageCounts}
        />
        {isStatsLoading &&
        chartData.length === 0 &&
        pathRows.length === 0 &&
        recentRows.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-6 py-4 text-sm text-muted-foreground shadow-sm">
            Loading automation stats...
          </div>
        ) : null}
      </div>
    </div>
  );
}
