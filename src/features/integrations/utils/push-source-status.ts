import { formatRelativeTime } from "@/lib/date";
import { isJsonObject } from "@/lib/utils";

import type { PushSourceKey, PushSourceStatus } from "../contracts";

/*
 * Pure rules for push-source delivery status: which catalog source a backend
 * key names, reading the server's answer and the lines the dialog shows.
 * No React, no network.
 */

/** Catalog id to the backend's key, for every source the status covers. */
const STATUS_KEY: Record<string, PushSourceKey> = {
  "webhook-in": "webhook",
  zapier: "zapier",
  make: "make",
  n8n: "n8n",
  mixpanel: "mixpanel",
  amplitude: "amplitude",
  segment: "segment",
  posthog: "posthog",
  rudderstack: "rudderstack",
  spindl: "spindl",
};

const CATALOG_ID = Object.fromEntries(
  Object.entries(STATUS_KEY).map(([id, key]) => [key, id])
) as Record<PushSourceKey, string>;

/** The backend key for a catalog source, or null when it has no status
 *  (the indexer, and anything that is not a push source). */
export const pushStatusKeyFor = (sourceId: string): PushSourceKey | null =>
  STATUS_KEY[sourceId] ?? null;

/** The catalog id for a backend key, or null for a key we do not know. */
export const catalogIdForPushKey = (key: string): string | null =>
  (CATALOG_ID as Record<string, string | undefined>)[key] ?? null;

const isKey = (v: unknown): v is PushSourceKey =>
  typeof v === "string" && v in CATALOG_ID;

const time = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v.trim() : null;

const count = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};

/** One source's status, or null when it names no source we know. */
export function toPushSourceStatus(raw: unknown): PushSourceStatus | null {
  if (!isJsonObject(raw) || !isKey(raw.source)) return null;
  return {
    source: raw.source,
    lastDeliveryAt: time(raw.lastDeliveryAt),
    deliveryCount: count(raw.deliveryCount),
    lastReceived: count(raw.lastReceived),
    lastAccepted: count(raw.lastAccepted),
    lastSkipped: count(raw.lastSkipped),
    lastTestAt: time(raw.lastTestAt),
    lastTestReceived: count(raw.lastTestReceived),
    lastTestAccepted: count(raw.lastTestAccepted),
    lastTestSkipped: count(raw.lastTestSkipped),
  };
}

/** The list read: every well-formed entry, the last one per source. */
export function toPushSourceStatuses(raw: unknown): PushSourceStatus[] {
  const list = Array.isArray(raw)
    ? raw
    : isJsonObject(raw) && Array.isArray(raw.sources)
      ? raw.sources
      : [];
  const bySource = new Map<PushSourceKey, PushSourceStatus>();
  for (const item of list) {
    const status = toPushSourceStatus(item);
    if (status) bySource.set(status.source, status);
  }
  return [...bySource.values()];
}

/** A source's entry in the list, or null when nothing has arrived. */
export function pushStatusFor(
  list: readonly PushSourceStatus[] | null | undefined,
  sourceId: string
): PushSourceStatus | null {
  const key = pushStatusKeyFor(sourceId);
  if (!key || !list) return null;
  return list.find((s) => s.source === key) ?? null;
}

/** Catalog ids that have had a live request. A test-key request alone does
 *  not count: it stores nothing. */
export function receivingPushSources(
  list: readonly PushSourceStatus[] | null | undefined
): Set<string> {
  const ids = new Set<string>();
  for (const s of list ?? []) {
    const id = catalogIdForPushKey(s.source);
    if (id && s.lastDeliveryAt) ids.add(id);
  }
  return ids;
}

/** No live request yet: the open dialog polls so the first one shows. */
export const isWaitingForPush = (status: PushSourceStatus | null): boolean =>
  !status?.lastDeliveryAt;

const NUMBER = new Intl.NumberFormat("en-US");
const n = (v: number) => NUMBER.format(v);

/** Why events were skipped. Spindl rows carry an address; everything else
 *  needs one identity. */
const skipHint = (sourceId: string): string =>
  sourceId === "spindl"
    ? "Each row needs an address."
    : "Each event needs a wallet, email or userId.";

const skippedEverything = (
  received: number,
  accepted: number,
  skipped: number
) => accepted === 0 && skipped > 0 && skipped >= received;

const allSkipped = (skipped: number) =>
  skipped === 1 ? "the event was skipped" : `all ${n(skipped)} were skipped`;

const when = (iso: string | null) => {
  const rel = formatRelativeTime(iso);
  return rel ? ` ${rel}` : "";
};

export type PushStatusTone = "waiting" | "ok" | "skipped";

export interface PushStatusLine {
  text: string;
  tone: PushStatusTone;
}

/** What the last live request did, or that nothing has arrived. */
export function pushDeliveryLine(
  status: PushSourceStatus | null,
  sourceId: string
): PushStatusLine {
  if (!status?.lastDeliveryAt) {
    return { text: "No events received yet", tone: "waiting" };
  }
  const total = `${n(status.deliveryCount)} ${
    status.deliveryCount === 1 ? "request" : "requests"
  } in total.`;
  const head = `Last request${when(status.lastDeliveryAt)}`;
  const { lastReceived: r, lastAccepted: a, lastSkipped: s } = status;
  if (skippedEverything(r, a, s)) {
    return {
      text: `${head}: ${allSkipped(s)}. ${skipHint(sourceId)} ${total}`,
      tone: "skipped",
    };
  }
  return {
    text: `${head}: ${n(r)} received, ${n(a)} accepted, ${n(s)} skipped. ${total}`,
    tone: "ok",
  };
}

/** What the last test-key request did, or null when there was none. */
export function pushTestLine(
  status: PushSourceStatus | null,
  sourceId: string
): PushStatusLine | null {
  if (!status?.lastTestAt) return null;
  const head = `Test request${when(status.lastTestAt)}`;
  const {
    lastTestReceived: r,
    lastTestAccepted: a,
    lastTestSkipped: s,
  } = status;
  const note = "(test key, nothing stored)";
  if (skippedEverything(r, a, s)) {
    return {
      text: `${head}: ${allSkipped(s)} ${note}. ${skipHint(sourceId)}`,
      tone: "skipped",
    };
  }
  const skipped = s > 0 ? `, ${n(s)} skipped` : "";
  return {
    text: `${head}: ${n(r)} received, ${n(a)} accepted${skipped} ${note}.`,
    tone: "ok",
  };
}
