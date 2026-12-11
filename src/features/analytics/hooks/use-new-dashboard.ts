"use client";

import { useDashboardDialogs } from "../stores/dashboard-dialogs.store";
import { useAnalyticsView } from "./use-analytics-view";

/**
 * What "New dashboard" does: name one while there is room, or explain the
 * limit when the plan's custom dashboards are all in use.
 */
export function useNewDashboard(): () => void {
  const { atLimit } = useAnalyticsView();
  const openNew = useDashboardDialogs((s) => s.openNewDashboard);
  const openLimit = useDashboardDialogs((s) => s.openLimit);
  return atLimit ? openLimit : openNew;
}
