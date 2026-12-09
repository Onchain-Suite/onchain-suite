import { queryOptions } from "@tanstack/react-query";

import { retryUnlessRefused } from "./templates.queries";
import { triggersService } from "./triggers.service";

export const triggerKeys = {
  all: (orgId: string | null) => ["emails-api", "triggers", orgId] as const,
};

export const triggerQueries = {
  /** Draft T7. Enabled only once the capability probe found the route. */
  list: (orgId: string | null, enabled: boolean) =>
    queryOptions({
      queryKey: triggerKeys.all(orgId),
      enabled: Boolean(orgId) && enabled,
      queryFn: ({ signal }) => triggersService.list(orgId ?? undefined, signal),
      retry: retryUnlessRefused,
    }),
};
