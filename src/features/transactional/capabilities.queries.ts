import { queryOptions } from "@tanstack/react-query";

import { capabilitiesService } from "./capabilities.service";
import type { TransactionalPart } from "./utils/capabilities";

export const capabilityKeys = {
  part: (orgId: string | null, part: TransactionalPart) =>
    ["emails-api", "capability", orgId, part] as const,
};

export const capabilityQueries = {
  /** Asked once per workspace per session: a backend does not grow routes while a tab is open. */
  part: (orgId: string | null, part: TransactionalPart) =>
    queryOptions({
      queryKey: capabilityKeys.part(orgId, part),
      enabled: Boolean(orgId),
      queryFn: ({ signal }) =>
        capabilitiesService.probe(part, orgId ?? undefined, signal),
      staleTime: Infinity,
      gcTime: Infinity,
      retry: false,
    }),
};
