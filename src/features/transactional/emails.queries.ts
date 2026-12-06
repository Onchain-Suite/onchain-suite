import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";

import type { EmailListFilters } from "./contracts";
import { emailsService } from "./emails.service";
import { OVERVIEW_SAMPLE } from "./utils/overview";
import { DeveloperApiError } from "@/integrations";

/** Query keys, scoped to the workspace so a switch never shows another's mail. */
export const emailLogKeys = {
  all: (orgId: string | null) => ["emails-api", "log", orgId] as const,
  list: (orgId: string | null, filters: EmailListFilters) =>
    ["emails-api", "log", orgId, "list", filters] as const,
  detail: (orgId: string | null, id: string | null) =>
    ["emails-api", "log", orgId, "detail", id] as const,
};

export const overviewKeys = {
  today: (orgId: string | null, since: string) =>
    ["emails-api", "log", orgId, "overview", since] as const,
};

export const emailLogQueries = {
  /** The Email API log, newest first, one cursor page at a time. */
  list: (orgId: string | null, filters: EmailListFilters) =>
    infiniteQueryOptions({
      queryKey: emailLogKeys.list(orgId, filters),
      enabled: Boolean(orgId),
      initialPageParam: null as string | null,
      queryFn: ({ pageParam, signal }) =>
        emailsService.list(filters, pageParam, orgId ?? undefined, signal),
      getNextPageParam: (last) => (last.has_more ? last.next_cursor : null),
      // A 403 (suspended, or no access) will not change on a retry.
      retry: (count, err) =>
        !(err instanceof DeveloperApiError && err.status === 403) && count < 1,
    }),

  /** One email with its recipients and events. A null id keeps it disabled. */
  detail: (orgId: string | null, id: string | null) =>
    queryOptions({
      queryKey: emailLogKeys.detail(orgId, id),
      enabled: Boolean(orgId && id),
      queryFn: ({ signal }) =>
        emailsService.get(id as string, orgId ?? undefined, signal),
      retry: (count, err) =>
        !(
          err instanceof DeveloperApiError &&
          (err.status === 403 || err.status === 404)
        ) && count < 1,
    }),

  /** One page of the log created since `since`, for the Overview tiles. */
  today: (orgId: string | null, since: string) =>
    queryOptions({
      queryKey: overviewKeys.today(orgId, since),
      enabled: Boolean(orgId),
      queryFn: ({ signal }) =>
        emailsService.list(
          { created_after: since },
          null,
          orgId ?? undefined,
          signal,
          OVERVIEW_SAMPLE
        ),
      retry: (count, err) =>
        !(err instanceof DeveloperApiError && err.status === 403) && count < 1,
    }),
};
