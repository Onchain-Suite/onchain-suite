"use client";

import "../components/analytics.css";
import { ChartBuilderDialog } from "../components/builder/chart-builder-dialog";
import { AnalyticsEmpty } from "../components/dashboard/analytics-empty";
import { DashboardContent } from "../components/dashboard/dashboard-content";
import { DashboardHeader } from "../components/dashboard/dashboard-header";
import { DeleteDashboardDialog } from "../components/dashboards/delete-dialog";
import { LimitDialog } from "../components/dashboards/limit-dialog";
import { NameDialog } from "../components/dashboards/name-dialog";
import { PublishDialog } from "../components/dashboards/publish-dialog";
import { TabBar } from "../components/tab-bar";
import { AnalyticsPeriodContext } from "../hooks/use-analytics-period";
import {
  AnalyticsDashContext,
  useAnalyticsView,
} from "../hooks/use-analytics-view";
import { useLocalDashboardImport } from "../hooks/use-local-dashboard-import";
import { useWorkspaceMode } from "@/onboarding";

interface AnalyticsDashboardProps {
  /** A built-in tab, `all` (the index), or a custom dashboard's id. */
  dash: string;
}

/**
 * Analytics, after the reference dashboard: built-in tabs on real data,
 * dashboards people make from the same measures, and read-only links to them.
 */
export function AnalyticsDashboard({ dash }: AnalyticsDashboardProps) {
  return (
    <AnalyticsDashContext value={dash}>
      <AnalyticsView />
    </AnalyticsDashContext>
  );
}

function AnalyticsView() {
  useLocalDashboardImport();
  const { mode } = useWorkspaceMode();
  const { period } = useAnalyticsView();

  // Nothing to chart until a source is connected: teach, don't skeleton.
  if (mode === "empty") return <AnalyticsEmpty />;

  return (
    <AnalyticsPeriodContext value={period}>
      <div className="an">
        <DashboardHeader />
        <TabBar />
        <DashboardContent />
        <ChartBuilderDialog />
        <NameDialog />
        <DeleteDashboardDialog />
        <PublishDialog />
        <LimitDialog />
      </div>
    </AnalyticsPeriodContext>
  );
}
