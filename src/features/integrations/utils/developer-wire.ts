/*
 * Pure normalizers for the Developer API family (`/developer/*`): raw wire
 * values in, typed contracts out. No network, so they are tested directly.
 */
import { isJsonObject } from "@/lib/utils";

import type {
  DeveloperKey,
  DeveloperKeyWithToken,
  KeyEnvironment,
  KeyScope,
  KeyStatus,
  WebhookEndpoint,
  WebhookStatus,
  WebhookTestResult,
} from "../contracts";

export const asString = (v: unknown): string =>
  typeof v === "string" ? v : "";
export const asNullableString = (v: unknown): string | null =>
  typeof v === "string" && v.length > 0 ? v : null;
export const asNumber = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) ? v : 0;
/** An HTTP status: a number on the wire, tolerated as a numeric string. */
export const asNullableStatus = (v: unknown): number | null => {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? n : null;
};
export const asStringArray = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

const KEY_ENVIRONMENTS = new Set<KeyEnvironment>(["live", "test"]);
const KEY_SCOPES = new Set<KeyScope>(["read_write", "read_only", "send_only"]);
const KEY_STATUSES = new Set<KeyStatus>(["active", "expiring", "revoked"]);
const WEBHOOK_STATUSES = new Set<WebhookStatus>([
  "active",
  "paused",
  "failing",
]);

/** Environment can arrive as `live`/`test` or embedded in a `prefix`. */
const toEnvironment = (raw: Record<string, unknown>): KeyEnvironment => {
  const v = raw.environment;
  if (typeof v === "string" && KEY_ENVIRONMENTS.has(v as KeyEnvironment)) {
    return v as KeyEnvironment;
  }
  const prefix = asString(raw.prefix);
  if (/^sk_test/i.test(prefix)) return "test";
  return "live";
};

const toScope = (v: unknown): KeyScope =>
  typeof v === "string" && KEY_SCOPES.has(v as KeyScope)
    ? (v as KeyScope)
    : "read_write";

/**
 * Derive the display status. Prefer the explicit `status` field; only if it is
 * missing fall back to inferring from `revokedAt` (past = revoked, future =
 * expiring). Defaults to `active` so a key with no signals is not greyed out.
 */
const toKeyStatus = (raw: Record<string, unknown>): KeyStatus => {
  const v = raw.status;
  if (typeof v === "string" && KEY_STATUSES.has(v as KeyStatus)) {
    return v as KeyStatus;
  }
  const revokedAt = asNullableString(raw.revokedAt);
  if (revokedAt) {
    const t = Date.parse(revokedAt);
    if (Number.isFinite(t)) return t <= Date.now() ? "revoked" : "expiring";
  }
  return "active";
};

export const normalizeKey = (raw: unknown): DeveloperKey | null => {
  if (!isJsonObject(raw)) return null;
  const id = asString(raw.id);
  if (id.length === 0) return null;
  return {
    id,
    name: asString(raw.name),
    prefix: asString(raw.prefix),
    environment: toEnvironment(raw),
    scope: toScope(raw.scope),
    status: toKeyStatus(raw),
    lastUsedAt: asNullableString(raw.lastUsedAt),
    revokedAt: asNullableString(raw.revokedAt),
    createdAt: asNullableString(raw.createdAt),
  };
};

export const normalizeKeyWithToken = (raw: unknown): DeveloperKeyWithToken => {
  const base = normalizeKey(raw);
  const obj = isJsonObject(raw) ? raw : {};
  const replacedRaw = isJsonObject(obj.replaced) ? obj.replaced : undefined;
  return {
    ...(base ?? {
      id: asString(obj.id),
      name: asString(obj.name),
      prefix: asString(obj.prefix),
      environment: toEnvironment(obj),
      scope: toScope(obj.scope),
      status: toKeyStatus(obj),
      lastUsedAt: asNullableString(obj.lastUsedAt),
      revokedAt: asNullableString(obj.revokedAt),
      createdAt: asNullableString(obj.createdAt),
    }),
    token: asString(obj.token),
    ...(replacedRaw
      ? {
          replaced: {
            id: asString(replacedRaw.id),
            expiresAt: asNullableString(replacedRaw.expiresAt),
          },
        }
      : {}),
  };
};

export const toWebhookStatus = (v: unknown): WebhookStatus =>
  typeof v === "string" && WEBHOOK_STATUSES.has(v as WebhookStatus)
    ? (v as WebhookStatus)
    : "active";

export const normalizeWebhook = (raw: unknown): WebhookEndpoint | null => {
  if (!isJsonObject(raw)) return null;
  const id = asString(raw.id);
  if (id.length === 0) return null;
  return {
    id,
    url: asString(raw.url),
    events: asStringArray(raw.events),
    status: toWebhookStatus(raw.status),
    secretHint: asNullableString(raw.secretHint),
    lastDeliveryAt: asNullableString(raw.lastDeliveryAt),
    lastDeliveryStatus: asNullableStatus(raw.lastDeliveryStatus),
    failureCount: asNumber(raw.failureCount),
    createdAt: asNullableString(raw.createdAt),
  };
};

/**
 * `POST /developer/webhooks/{id}/test`. A failed test is a 200 carrying
 * `{ ok: false, status, error }` (backend #1142): status 0 = never answered.
 */
export const toWebhookTestResult = (root: unknown): WebhookTestResult => {
  const obj = isJsonObject(root) ? root : {};
  const ok = obj.ok !== false;
  const error =
    typeof obj.error === "string" && obj.error.trim() ? obj.error : undefined;
  return {
    ok,
    status: asNullableStatus(obj.status) ?? (ok ? 200 : 0),
    ...(ok || !error ? {} : { error }),
  };
};
