"use client";

/**
 * The webhook delivery log and the signing-secret roll, beside the endpoint
 * routes in `developer.service.ts` (same family, same request helper): what
 * each endpoint was sent and how it answered, a replay of one delivery, the
 * board's health figures, and a reveal-once secret roll.
 *
 * Every call is bounded: the list and stats by the client's default timeout,
 * a replay (which waits for the customer's endpoint, up to 10s server-side) by
 * its own, and the list can be cancelled through `signal` when the filter
 * changes.
 */
import { isJsonObject } from "@/lib/utils";

import type {
  DeliveryOutcome,
  WebhookDeliveryPage,
  WebhookEndpointWithSecret,
  WebhookStats,
  WebhookTestResult,
} from "./contracts";
import { developerRequest } from "./developer.service";
import {
  asNullableStatus,
  asNullableString,
  asNumber,
  asString,
  asStringArray,
  normalizeWebhook,
  toWebhookStatus,
  toWebhookTestResult,
} from "./utils/developer-wire";
import {
  toDeliveryPage,
  toWebhookStats,
} from "./utils/webhook-deliveries-wire";

/** A replay waits on the customer's endpoint (10s) plus our own work. */
const REPLAY_TIMEOUT_MS = 25_000;
/** Reads should answer fast; past this the UI says so and offers Retry. */
const READ_TIMEOUT_MS = 15_000;

export interface ListDeliveriesOptions {
  outcome?: DeliveryOutcome;
  limit?: number;
  signal?: AbortSignal;
}

export const webhookDeliveriesService = {
  /** `GET /developer/webhooks/{id}/deliveries`, newest first. */
  async listDeliveries(
    endpointId: string,
    opts: ListDeliveriesOptions = {},
    orgId?: string
  ): Promise<WebhookDeliveryPage> {
    const params: Record<string, string | number> = {};
    if (opts.outcome) params.outcome = opts.outcome;
    if (opts.limit) params.limit = opts.limit;
    const payload = await developerRequest<unknown>(
      {
        method: "GET",
        url: `/developer/webhooks/${encodeURIComponent(endpointId)}/deliveries`,
        params,
        signal: opts.signal,
        timeout: READ_TIMEOUT_MS,
      },
      orgId
    );
    return toDeliveryPage(payload);
  },

  /** `GET /developer/webhooks/stats?hours=`: health per endpoint. */
  async stats(
    hours = 24,
    orgId?: string,
    signal?: AbortSignal
  ): Promise<WebhookStats> {
    const payload = await developerRequest<unknown>(
      {
        method: "GET",
        url: "/developer/webhooks/stats",
        params: { hours },
        signal,
        timeout: READ_TIMEOUT_MS,
      },
      orgId
    );
    return toWebhookStats(payload);
  },

  /**
   * `POST /developer/webhooks/{id}/deliveries/{attemptId}/replay`: the same
   * event and delivery id, signed with the current secret. A failing endpoint
   * resolves `{ ok: false }`; a delivery whose body was not kept is a 409.
   */
  async replay(
    endpointId: string,
    attemptId: string,
    orgId?: string
  ): Promise<WebhookTestResult> {
    const payload = await developerRequest<unknown>(
      {
        method: "POST",
        url: `/developer/webhooks/${encodeURIComponent(endpointId)}/deliveries/${encodeURIComponent(attemptId)}/replay`,
        timeout: REPLAY_TIMEOUT_MS,
      },
      orgId
    );
    return toWebhookTestResult(payload);
  },

  /**
   * `POST /developer/webhooks/{id}/roll-secret`: a new `whsec_…`, in full,
   * this once. Takes effect at once for every delivery that follows.
   */
  async rollSecret(
    endpointId: string,
    orgId?: string
  ): Promise<WebhookEndpointWithSecret> {
    const payload = await developerRequest<unknown>(
      {
        method: "POST",
        url: `/developer/webhooks/${encodeURIComponent(endpointId)}/roll-secret`,
        timeout: READ_TIMEOUT_MS,
      },
      orgId
    );
    const obj = isJsonObject(payload) ? payload : {};
    const base = normalizeWebhook(obj);
    return {
      ...(base ?? {
        id: asString(obj.id) || endpointId,
        url: asString(obj.url),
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
};
