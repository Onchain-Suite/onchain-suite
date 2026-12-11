import { queryOptions } from "@tanstack/react-query";

import { getSelectedOrganizationId } from "@/lib/utils";

import { analyticsService } from "./analytics.service";
import { analyticsChartsApi } from "./analytics-charts.service";
import type { AnalyticsPeriod, ChartDataQuery } from "./contracts";
import { dashboardsApi } from "./dashboards.service";

const ANALYTICS = "analytics" as const;

export const analyticsKeys = {
  all: [ANALYTICS] as const,
  /** Shared with the Home report line (the dashboard feature): not org-keyed. */
  dashboardOverview: () => ["dashboard", "overview"] as const,
  published: (token: string) => [ANALYTICS, "published", token] as const,
  source: (id: string, period: string, orgId: string) =>
    [ANALYTICS, "source", id, period, orgId] as const,
  /** Prefix of every dashboard read for one org; mutations invalidate it. */
  dashboards: (orgId: string) => [ANALYTICS, "dashboards", orgId] as const,
  dashboardList: (orgId: string) =>
    [...analyticsKeys.dashboards(orgId), "list"] as const,
  dashboard: (orgId: string, id: string) =>
    [...analyticsKeys.dashboards(orgId), "one", id] as const,
  dashboardLinks: (orgId: string, id: string) =>
    [...analyticsKeys.dashboards(orgId), "links", id] as const,
  catalog: (orgId: string) => [ANALYTICS, "catalog", orgId] as const,
  chartData: (orgId: string, period: string, charts: string) =>
    [ANALYTICS, "chart-data", orgId, period, charts] as const,
};

/**
 * One cache entry per set of charts, whatever their order: moving a card
 * around the page must not ask the server for the same numbers again.
 */
export const chartSetKey = (charts: readonly ChartDataQuery[]) =>
  charts
    .map((c) => `${c.id}:${c.metric}`)
    .sort()
    .join(",");

const currentOrg = () => getSelectedOrganizationId() ?? "";

export const analyticsQueries = {
  dashboardOverview: () =>
    queryOptions({
      queryKey: analyticsKeys.dashboardOverview(),
      queryFn: () => analyticsService.getDashboardOverview(),
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 60_000,
    }),
  published: (token: string) =>
    queryOptions({
      queryKey: analyticsKeys.published(token),
      queryFn: () => dashboardsApi.published(token),
      retry: false,
    }),
  dashboardList: () =>
    queryOptions({
      queryKey: analyticsKeys.dashboardList(currentOrg()),
      queryFn: () => dashboardsApi.list(),
    }),
  dashboard: (id: string) =>
    queryOptions({
      queryKey: analyticsKeys.dashboard(currentOrg(), id),
      queryFn: () => dashboardsApi.get(id),
    }),
  catalog: () =>
    queryOptions({
      queryKey: analyticsKeys.catalog(currentOrg()),
      queryFn: () => analyticsChartsApi.catalog(),
    }),
  chartData: (period: AnalyticsPeriod, charts: readonly ChartDataQuery[]) =>
    queryOptions({
      queryKey: analyticsKeys.chartData(
        currentOrg(),
        period,
        chartSetKey(charts)
      ),
      queryFn: () => analyticsChartsApi.chartData(period, [...charts]),
    }),
  dashboardLinks: (id: string) =>
    queryOptions({
      queryKey: analyticsKeys.dashboardLinks(currentOrg(), id),
      queryFn: () => dashboardsApi.links(id),
    }),
};
