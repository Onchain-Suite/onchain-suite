import { queryOptions } from "@tanstack/react-query";

import { connectionsService } from "./connections.service";
import { connectorRunsService } from "./connector-runs.service";

/** Prefix shared with the Settings Telegram/Discord cards, so saving here
 *  refreshes them too (and vice versa). */
export const CONNECTIONS_PREFIX = ["organization", "connections"] as const;

export const connectionsKeys = {
  /** Prefix of every connection-family query, for invalidation. */
  all: CONNECTIONS_PREFIX,
  list: (orgId: string | null) =>
    [...CONNECTIONS_PREFIX, "all", orgId] as const,
  /** A connector's background run. */
  run: (orgId: string | null, connector: string) =>
    ["organization", "integrations", "run", orgId, connector] as const,
  /** The product-events catalog, shared with the Settings revenue-events card. */
  eventsCatalog: (orgId: string | null) =>
    ["events", "catalog", orgId] as const,
};

export const connectionsQueries = {
  /** Connections are OWNER/ADMIN only: gate with `enabled` at the call site. */
  list: (orgId: string | null) =>
    queryOptions({
      queryKey: connectionsKeys.list(orgId),
      retry: false,
      staleTime: 60_000,
      queryFn: () => connectionsService.list(undefined, orgId ?? undefined),
    }),

  eventsCatalog: (orgId: string | null) =>
    queryOptions({
      queryKey: connectionsKeys.eventsCatalog(orgId),
      retry: false,
      staleTime: 5 * 60_000,
      queryFn: () => connectionsService.eventsCatalog(orgId ?? undefined),
    }),

  /** `refetchInterval` (polling while live) stays at the call site. */
  run: (orgId: string | null, connector: string) =>
    queryOptions({
      queryKey: connectionsKeys.run(orgId, connector),
      retry: false,
      staleTime: 0,
      queryFn: ({ signal }) =>
        connectorRunsService.status(connector, signal, orgId ?? undefined),
    }),
};
