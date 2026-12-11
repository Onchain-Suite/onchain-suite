"use client";

import { useQueryState } from "nuqs";
import { createContext, use } from "react";

import { DEFAULT_PERIOD, periodParser } from "../constants/period";
import type {
  AnalyticsPeriod,
  Dashboard,
  DashboardSummary,
  DashboardUsage,
} from "../contracts";
import { useDashboard, useDashboardList } from "./use-dashboards";

/** The route's `dash`: a built-in tab, `all` (the index), or a dashboard id. */
export const AnalyticsDashContext = createContext("all");

export interface AnalyticsView {
  dash: string;
  isIndex: boolean;
  /** The open dashboard; null on the index, while loading, or when not found. */
  dashboard: Dashboard | null;
  isLoading: boolean;
  dashboards: DashboardSummary[];
  customCount: number;
  /** Custom dashboards in use against the plan's limit. */
  usage: DashboardUsage;
  /** No room for another custom dashboard. */
  atLimit: boolean;
  /** The open dashboard is read-only: over the limit after a downgrade. */
  locked: boolean;
  period: AnalyticsPeriod;
  setPeriod: (period: AnalyticsPeriod) => void;
}

/**
 * What the analytics page is showing. Every part of the page reads it here
 * (the queries are shared, so this costs no extra request) rather than having
 * it passed down.
 */
export function useAnalyticsView(): AnalyticsView {
  const dash = use(AnalyticsDashContext);
  const isIndex = dash === "all";
  const one = useDashboard(isIndex ? "overview" : dash);
  const list = useDashboardList();
  const [fromUrl, setFromUrl] = useQueryState("period", periodParser);
  const dashboard = isIndex ? null : (one.data ?? null);
  const dashboards = list.data?.dashboards ?? [];
  const usage = list.data?.usage ?? { used: 0, limit: -1 };
  return {
    dash,
    isIndex,
    dashboard,
    isLoading: one.isLoading,
    dashboards,
    customCount: dashboards.filter((d) => !d.builtIn).length,
    usage,
    atLimit: usage.limit >= 0 && usage.used >= usage.limit,
    locked: dashboard?.locked ?? false,
    period: fromUrl ?? dashboard?.period ?? DEFAULT_PERIOD,
    setPeriod: (period) => {
      setFromUrl(period);
    },
  };
}
