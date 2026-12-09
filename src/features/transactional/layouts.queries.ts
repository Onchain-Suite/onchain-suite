import { queryOptions } from "@tanstack/react-query";

import { layoutsService } from "./layouts.service";
import { retryUnlessRefused } from "./templates.queries";

export const layoutKeys = {
  all: (orgId: string | null) => ["emails-api", "layouts", orgId] as const,
};

export const layoutQueries = {
  /** Draft T3. Enabled only once the capability probe found the route. */
  list: (orgId: string | null, enabled: boolean) =>
    queryOptions({
      queryKey: layoutKeys.all(orgId),
      enabled: Boolean(orgId) && enabled,
      queryFn: ({ signal }) => layoutsService.list(orgId ?? undefined, signal),
      retry: retryUnlessRefused,
    }),
};
