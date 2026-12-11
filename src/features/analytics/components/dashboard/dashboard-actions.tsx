"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { LayoutActions } from "./layout-actions";
import { MoreMenu } from "./more-menu";
import { PERIOD_OPTIONS } from "@/analytics/constants/period";
import type { AnalyticsPeriod } from "@/analytics/contracts";
import { useAnalyticsView } from "@/analytics/hooks/use-analytics-view";
import { useChartRoom } from "@/analytics/hooks/use-chart-room";
import { useNewDashboard } from "@/analytics/hooks/use-new-dashboard";
import { useDashboardDialogs } from "@/analytics/stores/dashboard-dialogs.store";
import { useDashboardLayout } from "@/analytics/stores/dashboard-layout.store";

/**
 * What can be done on this page, kept to a few: the period, rearranging, and
 * the one main action. Everything else is in the More menu.
 */
export function DashboardActions() {
  const { dashboard, period, setPeriod, locked, isIndex } = useAnalyticsView();
  const editing = useDashboardLayout((s) => s.draft !== null);
  const openNewChart = useDashboardDialogs((s) => s.openNewChart);
  const newDashboard = useNewDashboard();
  const room = useChartRoom();

  if (isIndex) {
    return (
      <Button size="sm" onClick={newDashboard}>
        <Icon icon={PlusSignIcon} className="size-4" />
        New dashboard
      </Button>
    );
  }
  if (!dashboard) return null;
  const canAddChart =
    !locked && (dashboard.builtIn || dashboard.charts.length > 0);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {editing ? null : (
        <Select
          value={period}
          onValueChange={(v) => setPeriod(v as AnalyticsPeriod)}
        >
          <SelectTrigger size="sm" aria-label="Period" className="w-[9.5rem]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {PERIOD_OPTIONS.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <LayoutActions />
      {canAddChart && !editing ? (
        <Button
          size="sm"
          onClick={openNewChart}
          disabled={room.full}
          title={
            room.full
              ? `A dashboard holds up to ${room.limits.maxCharts} charts.`
              : undefined
          }
        >
          <Icon icon={PlusSignIcon} className="size-4" />
          Add a chart
        </Button>
      ) : null}
      {editing ? null : <MoreMenu />}
    </div>
  );
}
