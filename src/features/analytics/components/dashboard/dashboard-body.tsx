"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import { BuiltInCards } from "../builtin-tab";
import { MetricCard } from "../metric-card";
import type { Dashboard } from "@/analytics/contracts";
import { useDashboardDialogs } from "@/analytics/stores/dashboard-dialogs.store";
import { describeChart } from "@/analytics/utils/chart-spec";
import { isBuiltIn } from "@/analytics/utils/dashboards";

const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");

interface DashboardBodyProps {
  dashboard: Dashboard;
}

/** A dashboard's cards: a built-in tab's layout, then the charts people added. */
export function DashboardBody({ dashboard }: DashboardBodyProps) {
  const editChart = useDashboardDialogs((s) => s.editChart);
  const openNewChart = useDashboardDialogs((s) => s.openNewChart);
  return (
    <div className="an-bento">
      {isBuiltIn(dashboard.id) ? <BuiltInCards tab={dashboard.id} /> : null}
      {dashboard.charts.map((c) => (
        <MetricCard
          key={c.id}
          title={c.title}
          meta={describeChart(c)}
          metric={c.metric}
          chart={c.chart}
          own
          onEdit={() => editChart(c)}
        />
      ))}
      {!dashboard.builtIn && dashboard.charts.length === 0 ? (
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
