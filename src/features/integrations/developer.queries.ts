import { queryOptions } from "@tanstack/react-query";

import { developerService } from "./developer.service";

/** Webhook topics change with a deploy, not a click. */
const TOPICS_STALE_MS = 30 * 60 * 1000;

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

  topics: (orgId: string | null) =>
    queryOptions({
      queryKey: developerKeys.topics(orgId),
      staleTime: TOPICS_STALE_MS,
      queryFn: () => developerService.listWebhookEvents(orgId ?? undefined),
    }),
};
