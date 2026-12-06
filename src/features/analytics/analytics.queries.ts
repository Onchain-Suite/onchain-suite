import { queryOptions } from "@tanstack/react-query";

import { getSelectedOrganizationId } from "@/lib/utils";

import { analyticsService } from "./analytics.service";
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
};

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
  dashboardLinks: (id: string) =>
    queryOptions({
      queryKey: analyticsKeys.dashboardLinks(currentOrg(), id),
      queryFn: () => dashboardsApi.links(id),
    }),
};
