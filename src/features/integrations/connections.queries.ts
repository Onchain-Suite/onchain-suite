import { queryOptions } from "@tanstack/react-query";

import { connectionsService } from "./connections.service";
import { connectorRunsService } from "./connector-runs.service";
import type { CatalogEnvironment } from "./contracts";
import { eventsService } from "./events.service";
import { ga4Service } from "./ga4.service";
import { googleSheetsService } from "./google-sheets.service";
import { identityWebhooksService } from "./identity-webhooks.service";
import { indexerStreamsService } from "./indexer-streams.service";
import { oauthService } from "./oauth.service";
import { pushSourcesService } from "./push-sources.service";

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
  /** Whether Google sign-in for Sheets is offered, and who is signed in.
   *  Outside the connections prefix: a save must not re-read it. */
  sheetsOauth: (orgId: string | null) =>
    ["organization", "integrations", "google-sheets-oauth", orgId] as const,
  /** Which OAuth providers (HubSpot, Salesforce, Intercom) this server can
   *  connect. Outside the connections prefix: a save must not re-read it. */
  oauthStatus: (orgId: string | null) =>
    ["organization", "integrations", "oauth-status", orgId] as const,
  /** The workspace's GA4 service account. Outside the connections prefix for
   *  the same reason. */
  ga4ServiceAccount: (orgId: string | null) =>
    ["organization", "integrations", "ga4-service-account", orgId] as const,
  /** The workspace's indexer stream webhook URLs, one per provider. */
  indexerEndpoints: (orgId: string | null) =>
    ["organization", "integrations", "indexer-endpoints", orgId] as const,
  /** What each push source last sent (counts, times). */
  pushSourceStatus: (orgId: string | null) =>
    ["organization", "integrations", "push-source-status", orgId] as const,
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

  /** OWNER/ADMIN only: gate with `enabled`. A 404 reads as unavailable. */
  sheetsOauth: (orgId: string | null) =>
    queryOptions({
      queryKey: connectionsKeys.sheetsOauth(orgId),
      retry: false,
      staleTime: 5 * 60_000,
      queryFn: () => googleSheetsService.oauthStatus(orgId ?? undefined),
    }),

  /** Any org member. Null when the server has no route yet (a 404), which
   *  callers read as "unknown". Changes only when ops add an OAuth app. */
  oauthStatus: (orgId: string | null) =>
    queryOptions({
      queryKey: connectionsKeys.oauthStatus(orgId),
      retry: false,
      staleTime: 30 * 60_000,
      queryFn: ({ signal }) => oauthService.status(signal, orgId ?? undefined),
    }),

  /** OWNER/ADMIN only: gate with `enabled`. Read only (never creates the
   *  account); creating it writes its answer straight into this key. The
   *  account never changes once made, so it is read once a session. A 404
   *  reads as unavailable. */
  ga4ServiceAccount: (orgId: string | null) =>
    queryOptions({
      queryKey: connectionsKeys.ga4ServiceAccount(orgId),
      retry: false,
      staleTime: Infinity,
      queryFn: () => ga4Service.serviceAccount(orgId ?? undefined),
    }),

  /** OWNER/ADMIN only: gate with `enabled`. Null when the server has no
   *  route yet (a 404). Mutations write their answer straight into this key;
   *  polling while nothing has arrived stays at the call site. */
  indexerEndpoints: (orgId: string | null) =>
    queryOptions({
      queryKey: connectionsKeys.indexerEndpoints(orgId),
      retry: false,
      staleTime: 60_000,
      queryFn: ({ signal }) =>
        indexerStreamsService.list(signal, orgId ?? undefined),
    }),

  /** Null when the server has no route yet (a 404). Polling while a dialog
   *  waits for the first request stays at the call site. */
  pushSourceStatus: (orgId: string | null) =>
    queryOptions({
      queryKey: connectionsKeys.pushSourceStatus(orgId),
      retry: false,
      staleTime: 60_000,
      queryFn: ({ signal }) =>
        pushSourcesService.status(signal, orgId ?? undefined),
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
