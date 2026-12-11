"use client";

import { DashboardActions } from "./dashboard-actions";
import { UsageChip } from "./usage-chip";
import { useAnalyticsView } from "@/analytics/hooks/use-analytics-view";
import { viewHeading } from "@/analytics/utils/view-heading";

/** The page title and sentence, how much of the limit is used, and the actions. */
export function DashboardHeader() {
  const view = useAnalyticsView();
  const { heading, sub } = viewHeading(view);

  return (
    <header className="an-head">
      <div>
        <h1>{heading}</h1>
        {sub ? <p className="an-head__sub">{sub}</p> : null}
      </div>
      <span className="an-head__grow" />
      {view.isIndex || (view.dashboard && !view.dashboard.builtIn) ? (
        <UsageChip />
      ) : null}
      <DashboardActions />
    </header>
  );
}
