"use client";

import type { Node } from "reactflow";

import { MessagesInFlow } from "./messages-in-flow";
import { PerformanceChart } from "./performance-chart";
import { RecentEntries } from "./recent-entries";
import { SplitReports } from "./split-reports";
import { StatsOverviewCards } from "./stats-overview-cards";
import { EmailKindsPanel } from "@/features/automation/components/email-kinds-panel";
import { useAutomationStats } from "@/features/automation/hooks/use-automation-stats";

/** The builder's Stats tab: overview, trend, recent entries and messages. */
export function AutomationStatsTab({
  automationId,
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
  const {
    statsOverview,
    hasGoal,
    goalLabel,
    chartData,
    pathRows,
    recentRows,
    messageRows,
    splitTitleById,
    isStatsLoading,
  } = useAutomationStats({ automationId, active, nodes, flowSettings });

  return (
    <div className="scrollbar-sleek flex-1 overflow-y-auto bg-muted/10 p-4 sm:p-6">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <StatsOverviewCards
          overview={statsOverview}
          hasGoal={hasGoal}
          goalLabel={goalLabel}
          lastTriggered={lastTriggered}
        />

        {/* Contacts, not entries: someone who entered three times counts
            once here, so this total can sit below Entries. */}
        <EmailKindsPanel
          kinds={statsOverview.emailKinds}
          scope="Distinct contacts ever enrolled, each counted once (can be fewer than Entries)"
        />

        {/* Charts Row */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <PerformanceChart chartData={chartData} />
          <RecentEntries recentRows={recentRows} />
        </div>

        <MessagesInFlow rows={messageRows} hasGoal={hasGoal} />

        <SplitReports
          reports={statsOverview.splits}
          titles={splitTitleById}
          hasGoal={hasGoal}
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
