"use client";

import type { AxiosError, AxiosRequestConfig } from "axios";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

/**
 * Developer API credentials for a workspace: server-side secret keys
 * (`sk_live_…` / `sk_test_…`) and outbound webhook endpoints.
 *
 * Two things the UI must not get wrong (docs/backend.md 5124-5270,
 * notes/product/developer-credentials-reference.md):
 *
 *  1. Secrets are returned EXACTLY ONCE. `POST /developer/keys` (and `roll`)
 *     return `token`; `POST /developer/webhooks` returns `secret`. Every later
 *     read is masked (`prefix`, `secretHint`). The create/roll flows must reveal
 *     the value before it is gone.
 *  2. Drive key-row state off `status` (`active` | `expiring` | `revoked`), NOT
 *     off `revokedAt` being truthy. A rolled key carries a FUTURE `revokedAt`
 *     and is still serving traffic until then; greying it out on any truthy
 *     `revokedAt` tells the customer their live key is dead while it works.
 */
import type {
  CreateKeyInput,
  CreateWebhookInput,
  DeveloperKey,
  DeveloperKeyWithToken,
  RollKeyInput,
  UpdateWebhookInput,
  WebhookEndpoint,
  WebhookEndpointWithSecret,
  WebhookTestResult,
} from "./contracts";
import {
  asNullableStatus,
  asNullableString,
  asNumber,
  asString,
  asStringArray,
  normalizeKey,
  normalizeKeyWithToken,
  normalizeWebhook,
  toWebhookStatus,
  toWebhookTestResult,
} from "./utils/developer-wire";

export type {
  CreateKeyInput,
  CreateWebhookInput,
  DeveloperKey,
  DeveloperKeyWithToken,
  KeyEnvironment,
  KeyScope,
  KeyStatus,
  RollKeyInput,
  UpdateWebhookInput,
  WebhookEndpoint,
  WebhookEndpointWithSecret,
  WebhookStatus,
  WebhookTestResult,
} from "./contracts/developer";

const pickOrgId = (orgId?: string) =>
  orgId ?? getSelectedOrganizationId() ?? null;

const extractData = <T>(payload: unknown): T => {
  if (isJsonObject(payload) && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
};

interface DeveloperApiErrorOptions {
  code?: string;
  status?: number;
  details?: Record<string, unknown>;
  cause?: unknown;
}

/**
 * Structured error carrying the backend `code` (e.g. `KEY_ALREADY_REVOKED`) so
 * callers can branch instead of string-matching a message.
 */
export class DeveloperApiError extends Error {
  readonly code?: string;
  readonly status?: number;
  /** The error's `details` (e.g. `{ reason }` on `SENDING_SUSPENDED`). */
  readonly details?: Record<string, unknown>;
  constructor(message: string, opts?: DeveloperApiErrorOptions) {
    super(message, opts?.cause ? { cause: opts.cause } : undefined);
    this.name = "DeveloperApiError";
    this.code = opts?.code;
    this.status = opts?.status;
    this.details = opts?.details;
  }
}

/**
 * The error envelope nests the thrown exception's own body under
 * `error.details` (`{ code, message, details }`), so the fields a caller wants
 * sit one level further in. Read whichever level carries them.
 */
const readDetails = (
  nestedError: Record<string, unknown> | undefined
): Record<string, unknown> | undefined => {
  const outer = isJsonObject(nestedError?.details)
    ? nestedError.details
    : undefined;
  if (outer && isJsonObject(outer.details)) return outer.details;
  return outer;
};

/**
 * One call to a developer route: adds the workspace header, unwraps the
 * `{ success, data }` envelope, and turns a failure into a
 * {@link DeveloperApiError} carrying the backend `code`. Shared with the Email
 * API log, which is the same family.
 */
export const developerRequest = async <T>(
  config: AxiosRequestConfig,
  orgId?: string
): Promise<T> => {
  const resolvedOrgId = pickOrgId(orgId);
  const headers = {
    ...(config.headers ?? {}),
    ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
    "x-onchain-silent-error": "1",
  };

  try {
    const res = await apiClient.request<T>({ ...config, headers });
    return extractData<T>(res.data);
  } catch (e) {
    const err = e as AxiosError<unknown>;
    const status = err.response?.status;
    const data = err.response?.data;
    const nestedError =
      isJsonObject(data) && isJsonObject(data.error) ? data.error : undefined;
    const message = isJsonObject(nestedError)
      ? nestedError.message
      : isJsonObject(data)
        ? data.message
        : typeof data === "string"
          ? data
          : (err.message ?? "Developer API request failed");
    const code =
      isJsonObject(nestedError) && typeof nestedError.code === "string"
        ? nestedError.code
        : isJsonObject(data) && typeof data.code === "string"
          ? data.code
          : undefined;
    throw new DeveloperApiError(String(message), {
      code,
      status,
      details: readDetails(nestedError),
      cause: e,
    });
  }
};

const request = developerRequest;

/** Read a list out of `[…]`, `{ items: […] }`, `{ data: […] }` or `{ keys/webhooks: […] }`. */
const extractArray = (payload: unknown, key: string): unknown[] => {
  const root = extractData<unknown>(payload);
  if (Array.isArray(root)) return root;
  if (isJsonObject(root)) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
    if (Array.isArray(root.items)) return root.items;
    if (Array.isArray(root.data)) return root.data;
  }
  return [];
};

export const developerService = {
  // ---- Secret keys -------------------------------------------------------

  /** `GET /developer/keys`. */
  async listKeys(orgId?: string): Promise<DeveloperKey[]> {
    const payload = await request<unknown>(
      { method: "GET", url: "/developer/keys" },
      orgId
    );
    return extractArray(payload, "keys")
      .map(normalizeKey)
      .filter((k): k is DeveloperKey => k !== null);
  },

  /**
   * `POST /developer/keys`. `environment` is REQUIRED (a body of just
   * `{ name, scope }` is a 400). Response carries the full `token`, once.
   */
  async createKey(
    input: CreateKeyInput,
    orgId?: string
  ): Promise<DeveloperKeyWithToken> {
    const body: Record<string, unknown> = { environment: input.environment };
    if (input.name && input.name.trim().length > 0)
      body.name = input.name.trim();
    if (input.scope) body.scope = input.scope;
    const payload = await request<unknown>(
      { method: "POST", url: "/developer/keys", data: body },
      orgId
    );
    return normalizeKeyWithToken(payload);
  },

  /**
   * `POST /developer/keys/{keyId}/roll`. Issues a replacement (inheriting name,
   * scope and environment) and expires this one after `expireInHours` (0-168;
   * 0 = immediately). Returns the new row + `token` once + `replaced`.
   */
  async rollKey(
    keyId: string,
    input: RollKeyInput,
    orgId?: string
  ): Promise<DeveloperKeyWithToken> {
    const expireInHours = Math.min(
      168,
      Math.max(0, Math.round(input.expireInHours))
    );
    const payload = await request<unknown>(
      {
        method: "POST",
        url: `/developer/keys/${keyId}/roll`,
        data: { expireInHours },
      },
      orgId
    );
    return normalizeKeyWithToken(payload);
  },

  /** `DELETE /developer/keys/{keyId}` - revoke (brings a rolled expiry to now). */
  async revokeKey(keyId: string, orgId?: string): Promise<void> {
    await request<unknown>(
      { method: "DELETE", url: `/developer/keys/${keyId}` },
      orgId
    );
  },

  // ---- Webhooks ----------------------------------------------------------

  /** `GET /developer/webhooks/events` - the subscribable topic catalog. */
  async listWebhookEvents(orgId?: string): Promise<string[]> {
    const payload = await request<unknown>(
      { method: "GET", url: "/developer/webhooks/events" },
      orgId
    );
    const root = extractData<unknown>(payload);
    if (isJsonObject(root) && Array.isArray(root.events)) {
      return asStringArray(root.events);
    }
    return asStringArray(root);
  },

  /** `GET /developer/webhooks`. */
  async listWebhooks(orgId?: string): Promise<WebhookEndpoint[]> {
    const payload = await request<unknown>(
      { method: "GET", url: "/developer/webhooks" },
      orgId
    );
    return extractArray(payload, "webhooks")
      .map(normalizeWebhook)
      .filter((w): w is WebhookEndpoint => w !== null);
  },

  /**
   * `POST /developer/webhooks`. `url` must be https and at least one valid topic
   * is required (else 400). Response carries the full `whsec_…` secret, once.
   */
  async createWebhook(
    input: CreateWebhookInput,
    orgId?: string
  ): Promise<WebhookEndpointWithSecret> {
    const payload = await request<unknown>(
      {
        method: "POST",
        url: "/developer/webhooks",
        data: { url: input.url, events: input.events },
      },
      orgId
    );
    const obj = isJsonObject(extractData<unknown>(payload))
      ? extractData<Record<string, unknown>>(payload)
      : {};
    const base = normalizeWebhook(obj);
    return {
      ...(base ?? {
        id: asString(obj.id),
        url: asString(obj.url) || input.url,
        events: asStringArray(obj.events),
        status: toWebhookStatus(obj.status),
        secretHint: asNullableString(obj.secretHint),
        lastDeliveryAt: asNullableString(obj.lastDeliveryAt),
        lastDeliveryStatus: asNullableStatus(obj.lastDeliveryStatus),
        failureCount: asNumber(obj.failureCount),
        createdAt: asNullableString(obj.createdAt),
      }),
      secret: asString(obj.secret),
    };
  },

  /**
   * `PATCH /developer/webhooks/{id}` - pause/resume or change topics. Setting
   * `status: "active"` clears the failure streak.
   */
  async updateWebhook(
    id: string,
    input: UpdateWebhookInput,
    orgId?: string
  ): Promise<WebhookEndpoint | null> {
    const payload = await request<unknown>(
      { method: "PATCH", url: `/developer/webhooks/${id}`, data: input },
      orgId
    );
    return normalizeWebhook(extractData<unknown>(payload));
  },

  /**
   * `POST /developer/webhooks/{id}/test` - signed `ping` down the real path.
   * Resolves with how the endpoint answered, failed tests included
   * (`ok: false` with the backend's `error`); only a request that never
   * reached our API rejects.
   */
  async testWebhook(id: string, orgId?: string): Promise<WebhookTestResult> {
    const payload = await request<unknown>(
      { method: "POST", url: `/developer/webhooks/${id}/test` },
      orgId
    );
    return toWebhookTestResult(extractData<unknown>(payload));
  },

  /** `DELETE /developer/webhooks/{id}`. */
  async deleteWebhook(id: string, orgId?: string): Promise<void> {
    await request<unknown>(
      { method: "DELETE", url: `/developer/webhooks/${id}` },
      orgId
    );
  },
};
