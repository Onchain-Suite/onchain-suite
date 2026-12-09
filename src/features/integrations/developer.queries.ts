import { queryOptions } from "@tanstack/react-query";

import type { DeliveryOutcome } from "./contracts";
import { developerService } from "./developer.service";
import { webhookDeliveriesService } from "./webhook-deliveries.service";

/** Webhook topics change with a deploy, not a click. */
const TOPICS_STALE_MS = 30 * 60 * 1000;
/** Health figures move with deliveries; a minute old is still true enough. */
const STATS_STALE_MS = 60 * 1000;
/** The board's health window, in hours. */
export const WEBHOOK_STATS_WINDOW_HOURS = 24;

/** Query keys, scoped to the workspace so a switch never shows another's keys. */
export const developerKeys = {
  all: ["developer"] as const,
  /** Prefix of every API-key query, for invalidation. */
  keysAll: () => ["developer", "keys"] as const,
  keys: (orgId: string | null) => ["developer", "keys", orgId] as const,
  /** Prefix of every webhook-endpoint query, for invalidation. */
  webhooksAll: () => ["developer", "webhooks"] as const,
  webhooks: (orgId: string | null) => ["developer", "webhooks", orgId] as const,
  topics: (orgId: string | null) =>
    ["developer", "webhook-events", orgId] as const,
  /** Under the webhooks prefix, so any endpoint change refreshes them too. */
  stats: (orgId: string | null) =>
    ["developer", "webhooks", orgId, "stats"] as const,
  deliveriesAll: (orgId: string | null, endpointId: string) =>
    ["developer", "webhooks", orgId, "deliveries", endpointId] as const,
  deliveries: (
    orgId: string | null,
    endpointId: string,
    outcome: DeliveryOutcome | null
  ) =>
    [
      "developer",
      "webhooks",
      orgId,
      "deliveries",
      endpointId,
      { outcome },
    ] as const,
};

export const developerQueries = {
  keys: (orgId: string | null) =>
    queryOptions({
      queryKey: developerKeys.keys(orgId),
      queryFn: () => developerService.listKeys(orgId ?? undefined),
    }),

  webhooks: (orgId: string | null) =>
    queryOptions({
      queryKey: developerKeys.webhooks(orgId),
      queryFn: () => developerService.listWebhooks(orgId ?? undefined),
    }),

  stats: (orgId: string | null) =>
    queryOptions({
      queryKey: developerKeys.stats(orgId),
      staleTime: STATS_STALE_MS,
      queryFn: ({ signal }) =>
        webhookDeliveriesService.stats(
          WEBHOOK_STATS_WINDOW_HOURS,
          orgId ?? undefined,
          signal
        ),
    }),

  deliveries: (
    orgId: string | null,
    endpointId: string,
    outcome: DeliveryOutcome | null
  ) =>
    queryOptions({
      queryKey: developerKeys.deliveries(orgId, endpointId, outcome),
      queryFn: ({ signal }) =>
        webhookDeliveriesService.listDeliveries(
          endpointId,
          { outcome: outcome ?? undefined, signal },
          orgId ?? undefined
        ),
    }),

  topics: (orgId: string | null) =>
    queryOptions({
      queryKey: developerKeys.topics(orgId),
      staleTime: TOPICS_STALE_MS,
      queryFn: () => developerService.listWebhookEvents(orgId ?? undefined),
    }),
};
