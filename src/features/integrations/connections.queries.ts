import { queryOptions } from "@tanstack/react-query";

import { connectionsService } from "./connections.service";
import { connectorRunsService } from "./connector-runs.service";
import type { CatalogEnvironment } from "./contracts";
import { eventsService } from "./events.service";
import { googleSheetsService } from "./google-sheets.service";
import { identityWebhooksService } from "./identity-webhooks.service";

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
  eventsCatalog: (
    orgId: string | null,
    environment: CatalogEnvironment = "live"
  ) =>
    environment === "live"
      ? (["events", "catalog", orgId] as const)
      : (["events", "catalog", orgId, environment] as const),
  /** An identity provider's live-updates webhook (URL, secret state). */
  identityWebhook: (orgId: string | null, connector: string) =>
    [...CONNECTIONS_PREFIX, "webhook", orgId, connector] as const,
  /** Which Google service account a sheet must be shared with. */
  sheetsConfig: (orgId: string | null) =>
    [...CONNECTIONS_PREFIX, "google-sheets-config", orgId] as const,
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

  eventsCatalog: (
    orgId: string | null,
    environment: CatalogEnvironment = "live"
  ) =>
    queryOptions({
      queryKey: connectionsKeys.eventsCatalog(orgId, environment),
      retry: false,
      staleTime: 5 * 60_000,
      queryFn: () => eventsService.catalog(orgId ?? undefined, environment),
    }),

  /** Deployment-level: changes only when ops change the service account. */
  sheetsConfig: (orgId: string | null) =>
    queryOptions({
      queryKey: connectionsKeys.sheetsConfig(orgId),
      retry: false,
      staleTime: 60 * 60_000,
      queryFn: () => googleSheetsService.config(orgId ?? undefined),
    }),

  /** Null when the server has no webhook route for the connector. */
  identityWebhook: (orgId: string | null, connector: string) =>
    queryOptions({
      queryKey: connectionsKeys.identityWebhook(orgId, connector),
      retry: false,
      staleTime: 60_000,
      queryFn: ({ signal }) =>
        identityWebhooksService.get(connector, signal, orgId ?? undefined),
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
