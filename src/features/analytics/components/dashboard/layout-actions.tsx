"use client";

import { useAnalyticsView } from "@/analytics/hooks/use-analytics-view";
import { useDashboardCommands } from "@/analytics/hooks/use-dashboard-commands";
import { useDashboardLayout } from "@/analytics/stores/dashboard-layout.store";
import { layoutChanged } from "@/analytics/utils/layout";

/** "Edit layout" on a custom dashboard, and Cancel / Done while editing. */
export function LayoutActions() {
  const { dashboard, locked } = useAnalyticsView();
  const draft = useDashboardLayout((s) => s.draft);
  const begin = useDashboardLayout((s) => s.begin);
  const end = useDashboardLayout((s) => s.end);
  const { saveLayout } = useDashboardCommands();

  // Only custom dashboards can be rearranged, and only with something to move.
  if (
    !dashboard ||
    dashboard.builtIn ||
    locked ||
    dashboard.charts.length < 2
  ) {
    return null;
  }
  if (!draft) {
    return (
      <button
        type="button"
        className="an-tabs__btn"
        onClick={() => begin(dashboard.charts)}
      >
        Edit layout
      </button>
    );
  }
  return (
    <>
      <button type="button" className="an-tabs__btn" onClick={end}>
        Cancel
      </button>
      <button
        type="button"
        className="an-tabs__btn"
        onClick={() =>
          layoutChanged(dashboard.charts, draft) ? saveLayout() : end()
        }
      >
        Done
      </button>
    </>
  );
}
