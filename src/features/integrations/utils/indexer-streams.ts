import { formatRelativeTime } from "@/lib/date";
import { isJsonObject } from "@/lib/utils";

import type { IndexerProvider, IndexerStreamEndpoint } from "../contracts";

/*
 * Pure rules for indexer stream endpoints: the per-provider copy, reading the
 * server's answer and saying where a URL stands. No React, no network.
 */

export interface IndexerProviderCopy {
  label: string;
  /** Where, in the provider, the URL goes. */
  where: string;
  /** What the provider calls the secret it signs deliveries with. */
  secretLabel: string;
  /** The provider can send an Authorization header, so the sk_ header route
   *  works for it too. */
  sendsHeaders: boolean;
}

export const INDEXER_PROVIDER_COPY: Record<
  IndexerProvider,
  IndexerProviderCopy
> = {
  alchemy: {
    label: "Alchemy",
    where:
      "In Alchemy, go to Dashboard → Data → Webhooks, create a Custom webhook and paste this as its Webhook URL.",
    secretLabel: "Signing key",
    sendsHeaders: false,
  },
  quicknode: {
    label: "QuickNode",
    where:
      "In QuickNode Streams, pick Webhook as the destination and paste this as its URL.",
    secretLabel: "Security token",
    sendsHeaders: true,
  },
  goldsky: {
    label: "Goldsky",
    where: "In your Goldsky Mirror pipeline, use this as the webhook sink URL.",
    secretLabel: "Webhook secret",
    sendsHeaders: true,
  },
  moralis: {
    label: "Moralis",
    where: "In Moralis Streams, paste this as the stream's Webhook URL.",
    secretLabel: "Streams secret",
    sendsHeaders: false,
  },
};

/** Picker order. */
export const INDEXER_PROVIDERS: readonly IndexerProvider[] = [
  "alchemy",
  "quicknode",
  "goldsky",
  "moralis",
];

const isProvider = (v: unknown): v is IndexerProvider =>
  typeof v === "string" && v in INDEXER_PROVIDER_COPY;

const nonEmpty = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v.trim() : null;

/** One endpoint from the server, or null when it has no provider or URL. */
export function toIndexerStreamEndpoint(
  raw: unknown
): IndexerStreamEndpoint | null {
  if (!isJsonObject(raw) || !isProvider(raw.provider)) return null;
  const url = nonEmpty(raw.url);
  if (!url) return null;
  const count = Number(raw.deliveryCount);
  return {
    provider: raw.provider,
    url,
    hasSigningSecret: raw.hasSigningSecret === true,
    signatureSupported: raw.signatureSupported === true,
    createdAt: nonEmpty(raw.createdAt) ?? "",
    lastDeliveryAt: nonEmpty(raw.lastDeliveryAt),
    deliveryCount: Number.isFinite(count) && count > 0 ? Math.floor(count) : 0,
  };
}

/** The list read: every well-formed endpoint, one per provider. */
export function toIndexerStreamEndpoints(
  raw: unknown
): IndexerStreamEndpoint[] {
  const list = Array.isArray(raw)
    ? raw
    : isJsonObject(raw) && Array.isArray(raw.endpoints)
      ? raw.endpoints
      : [];
  const byProvider = new Map<IndexerProvider, IndexerStreamEndpoint>();
  for (const item of list) {
    const endpoint = toIndexerStreamEndpoint(item);
    if (endpoint) byProvider.set(endpoint.provider, endpoint);
  }
  return INDEXER_PROVIDERS.flatMap((p) => {
    const e = byProvider.get(p);
    return e ? [e] : [];
  });
}

/** The list with `next` in place of its provider's entry (or added). */
export function upsertIndexerEndpoint(
  list: IndexerStreamEndpoint[] | null | undefined,
  next: IndexerStreamEndpoint
): IndexerStreamEndpoint[] {
  const rest = (list ?? []).filter((e) => e.provider !== next.provider);
  return INDEXER_PROVIDERS.flatMap((p) => {
    if (p === next.provider) return [next];
    const e = rest.find((x) => x.provider === p);
    return e ? [e] : [];
  });
}

/** Nothing arrived yet: the dialog polls so the first delivery shows. */
export const isWaitingForDelivery = (e: IndexerStreamEndpoint): boolean =>
  e.deliveryCount === 0 || !e.lastDeliveryAt;

const COUNT = new Intl.NumberFormat("en-US");

/** The status line under a URL. */
export function indexerDeliveryStatus(e: IndexerStreamEndpoint): string {
  if (isWaitingForDelivery(e)) return "Waiting for the first delivery";
  const when = formatRelativeTime(e.lastDeliveryAt);
  const count = `${COUNT.format(e.deliveryCount)} ${
    e.deliveryCount === 1 ? "delivery" : "deliveries"
  }`;
  return when ? `Last delivery ${when}, ${count}` : count;
}

/** Which provider the dialog opens on: the first with a URL, else Alchemy. */
export function initialIndexerProvider(
  list: IndexerStreamEndpoint[] | null | undefined
): IndexerProvider {
  return list?.[0]?.provider ?? INDEXER_PROVIDERS[0];
}
