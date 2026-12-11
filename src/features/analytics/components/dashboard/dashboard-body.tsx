"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import { BuiltInCards } from "../builtin-tab";
import { StoredChartCard } from "../stored-chart-card";
import { LayoutEditor } from "./layout-editor";
import type { Dashboard } from "@/analytics/contracts";
import { useAnalyticsView } from "@/analytics/hooks/use-analytics-view";
import { useDashboardDialogs } from "@/analytics/stores/dashboard-dialogs.store";
import { useDashboardLayout } from "@/analytics/stores/dashboard-layout.store";
import { isBuiltIn } from "@/analytics/utils/dashboards";

const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");

interface DashboardBodyProps {
  dashboard: Dashboard;
}

/** A dashboard's cards: a built-in tab's layout, then the charts people added. */
export function DashboardBody({ dashboard }: DashboardBodyProps) {
  const openNewChart = useDashboardDialogs((s) => s.openNewChart);
  const { locked } = useAnalyticsView();
  const draft = useDashboardLayout((s) => s.draft);
  if (draft) return <LayoutEditor charts={draft} />;
  return (
    <div className="an-bento">
      {isBuiltIn(dashboard.id) ? <BuiltInCards tab={dashboard.id} /> : null}
      {dashboard.charts.map((c) => (
        <StoredChartCard key={c.id} chart={c} />
      ))}
      {!dashboard.builtIn && !locked && dashboard.charts.length === 0 ? (
        <button
          type="button"
          className="an-addchart an-bfull"
          onClick={openNewChart}
        >
          <span className="an-addchart__ic">
            <PlusIcon aria-hidden="true" />
          </span>
          <span>
            <b>Add a chart</b>
            <span>
              Pick a measure and how to draw it: reach, engagement, conversions,
              audience or on-chain.
            </span>
          </span>
        </button>
      ) : null}
    </div>
  );
}
