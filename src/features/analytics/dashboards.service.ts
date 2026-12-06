import { httpDashboardsApi } from "./dashboards-http.service";
import { localDashboardsApi } from "./dashboards-local.service";
import type { DashboardsApi } from "./types/dashboards-api";

export type * from "./contracts/dashboards";
export { localDashboardsApi } from "./dashboards-local.service";
export type { DashboardsApi } from "./types/dashboards-api";

/**
 * Dashboards are the author's own working set, so they stay in this browser;
 * only PUBLISHING (and reading a published link) needs the backend. When the
 * endpoints are live (`NEXT_PUBLIC_ANALYTICS_DASHBOARDS_API=1`) the publish,
 * revoke, links and public-read methods go server-side while create/edit/delete
 * stay local - so a share link works for anyone, not just this browser.
 */
export const dashboardsApi: DashboardsApi =
  process.env.NEXT_PUBLIC_ANALYTICS_DASHBOARDS_API === "1"
    ? {
        ...localDashboardsApi,
        local: false,
        links: httpDashboardsApi.links,
        allLinks: httpDashboardsApi.allLinks,
        publish: httpDashboardsApi.publish,
        revoke: httpDashboardsApi.revoke,
        published: httpDashboardsApi.published,
        recordView: httpDashboardsApi.recordView,
      }
    : localDashboardsApi;
