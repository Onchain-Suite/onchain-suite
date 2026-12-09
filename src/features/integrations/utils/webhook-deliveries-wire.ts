/*
 * Pure normalizers for the webhook delivery log (`/developer/webhooks/{id}/
 * deliveries`, `/developer/webhooks/stats`): raw wire values in, typed
 * contracts out. No network, so they are tested directly.
 */
import { isJsonObject } from "@/lib/utils";

import type {
  DeliveryTrigger,
  WebhookDelivery,
  WebhookDeliveryPage,
  WebhookEndpointStats,
  WebhookStats,
} from "../contracts";
import {
  asNullableStatus,
  asNullableString,
  asNumber,
  asString,
} from "./developer-wire";

const TRIGGERS = new Set<DeliveryTrigger>(["event", "test", "replay"]);

/** A count or a duration: a finite number, else null (unknown is not 0). */
const asNullableNumber = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

/** A 0-1 rate; anything outside it, or missing, is unknown. */
const asNullableRate = (v: unknown): number | null => {
  const n = asNullableNumber(v);
  return n !== null && n >= 0 && n <= 1 ? n : null;
};

export const normalizeDelivery = (raw: unknown): WebhookDelivery | null => {
  if (!isJsonObject(raw)) return null;
  const id = asString(raw.id);
  if (!id) return null;
  const trigger = asString(raw.trigger) as DeliveryTrigger;
  return {
    id,
    deliveryId: asString(raw.deliveryId),
    event: asString(raw.event),
    trigger: TRIGGERS.has(trigger) ? trigger : "event",
    attempt: Math.max(1, Math.floor(asNumber(raw.attempt)) || 1),
    ok: raw.ok === true,
    statusCode: asNullableStatus(raw.statusCode),
    durationMs: asNullableNumber(raw.durationMs),
    error: asNullableString(raw.error),
    request: asNullableString(raw.request),
    response: asNullableString(raw.response),
    createdAt: asString(raw.createdAt),
  };
};

export const toDeliveryPage = (root: unknown): WebhookDeliveryPage => {
  const obj = isJsonObject(root) ? root : {};
  const list = Array.isArray(root)
    ? root
    : Array.isArray(obj.deliveries)
      ? obj.deliveries
      : [];
  return {
    deliveries: list
      .map(normalizeDelivery)
      .filter((d): d is WebhookDelivery => d !== null),
    retentionDays: asNullableNumber(obj.retentionDays) ?? 14,
  };
};

const normalizeEndpointStats = (raw: unknown): WebhookEndpointStats | null => {
  if (!isJsonObject(raw)) return null;
  const endpointId = asString(raw.endpointId);
  if (!endpointId) return null;
  return {
    endpointId,
    attempts: asNumber(raw.attempts),
    succeeded: asNumber(raw.succeeded),
    failed: asNumber(raw.failed),
    successRate: asNullableRate(raw.successRate),
    avgDurationMs: asNullableNumber(raw.avgDurationMs),
    lastAttemptAt: asNullableString(raw.lastAttemptAt),
  };
};

export const toWebhookStats = (root: unknown): WebhookStats => {
  const obj = isJsonObject(root) ? root : {};
  const list = Array.isArray(obj.endpoints) ? obj.endpoints : [];
  return {
    windowHours: asNullableNumber(obj.windowHours) ?? 24,
    endpoints: list
      .map(normalizeEndpointStats)
      .filter((s): s is WebhookEndpointStats => s !== null),
  };
};
