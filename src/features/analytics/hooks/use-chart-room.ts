"use client";

import { DEFAULT_DASHBOARD_LIMITS } from "../constants/setup";
import type { DashboardLimits } from "../contracts";
import { type PageRoom, pageRoom } from "../utils/page-room";
import { useAnalyticsView } from "./use-analytics-view";
import { useCatalog } from "./use-catalog";

interface ChartRoom extends PageRoom {
  limits: DashboardLimits;
}

/** How much room the open dashboard has left, from the server's page limits. */
export function useChartRoom(editingId?: string): ChartRoom {
  const { dashboard } = useAnalyticsView();
  const { data } = useCatalog();
  const limits = data?.limits ?? DEFAULT_DASHBOARD_LIMITS;
  return { ...pageRoom(dashboard?.charts ?? [], limits, editingId), limits };
}
