import { queryOptions } from "@tanstack/react-query";

import { analyticsKeys, dashboardsApi } from "@/analytics";
import { inboxService } from "@/inbox";

/**
 * Keys owned by Home. Shapes match the inline literals they replace. The
 * all-links key sits under the analytics dashboards prefix, so publishing or
 * revoking a dashboard refreshes it.
 */
export const dashboardKeys = {
  latestUnread: () => ["home", "latest-unread"] as const,
  allLinks: (organizationId: string | null | undefined) =>
    [...analyticsKeys.dashboards(organizationId ?? ""), "all-links"] as const,
};

export const dashboardQueries = {
  /** The newest unread inbox thread, for Home's "today" list. */
  latestUnread: () =>
    queryOptions({
      queryKey: dashboardKeys.latestUnread(),
      queryFn: () =>
        inboxService.listThreads({ folder: "INBOX", unread: true, limit: 1 }),
      staleTime: 60_000,
    }),

  /** Whether any dashboard has a published link. */
  hasPublishedLink: (organizationId: string | null | undefined) =>
    queryOptions({
      queryKey: dashboardKeys.allLinks(organizationId),
      queryFn: async () => (await dashboardsApi.allLinks()).length > 0,
    }),
};
