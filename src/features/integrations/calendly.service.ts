"use client";

import { integration, request } from "./connections.service";
import type {
  CalendlyEventTypeRouting,
  CalendlyRouting,
  CalendlyRoutingRule,
  CalendlyStatus,
  LeadRoutingBody,
} from "./contracts";
import {
  toCalendlyEventType,
  toCalendlyRouting,
  toCalendlyStatus,
} from "./utils/calendly";
import { ConnectionsError } from "./utils/connection-errors";
import { toRoutingRule } from "./utils/lead-routing";

export type * from "./contracts/calendly";

const TIMEOUT_MS = 15_000;
/** Creating the webhook and listing event types wait on Calendly. */
const CALENDLY_TIMEOUT_MS = 30_000;
const calendly = (tail = "") => integration(`calendly${tail}`);

/**
 * Calendly settings (onchain-backend PR 1216, API.md "Calendly"): the
 * connection's status and booking webhook, and where bookings go, by default
 * and per event type. OWNER/ADMIN only. Errors are `ConnectionsError` with
 * the backend's `CALENDLY_*` code; a route this server lacks is
 * `NOT_DEPLOYED`. Connecting itself is a browser navigation to
 * `oauthService.authorizeUrl("calendly")`.
 */
export const calendlyService = {
  async status(signal?: AbortSignal, orgId?: string): Promise<CalendlyStatus> {
    const data = await request(
      { method: "GET", url: calendly("/status"), signal, timeout: TIMEOUT_MS },
      orgId
    );
    return toCalendlyStatus(data);
  },

  /** Create the booking webhook again (a new URL). 422 says why it failed. */
  async retryWebhook(orgId?: string): Promise<CalendlyStatus> {
    const data = await request(
      {
        method: "POST",
        url: calendly("/webhook"),
        timeout: CALENDLY_TIMEOUT_MS,
      },
      orgId
    );
    return toCalendlyStatus(data);
  },

  async routing(
    signal?: AbortSignal,
    orgId?: string
  ): Promise<CalendlyRouting> {
    const data = await request(
      {
        method: "GET",
        url: calendly("/routing"),
        signal,
        timeout: CALENDLY_TIMEOUT_MS,
      },
      orgId
    );
    return toCalendlyRouting(data);
  },

  /** The list and tags every booking gets. */
  async saveDefault(
    body: LeadRoutingBody,
    orgId?: string
  ): Promise<CalendlyRoutingRule> {
    const data = await request(
      {
        method: "PUT",
        url: calendly("/routing/default"),
        data: body,
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return toRoutingRule(data);
  },

  /** An event type's list and tags, added to the default for its bookings. */
  async saveEventType(
    eventTypeId: string,
    body: LeadRoutingBody,
    orgId?: string
  ): Promise<CalendlyEventTypeRouting> {
    const data = await request(
      {
        method: "PUT",
        url: calendly(
          `/routing/event-types/${encodeURIComponent(eventTypeId)}`
        ),
        data: body,
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    const rule = toCalendlyEventType(data);
    if (!rule) {
      throw new ConnectionsError(
        "The server did not return the event type.",
        "BAD_RESPONSE",
        200
      );
    }
    return rule;
  },

  /** Removes the webhook at Calendly, revokes the tokens and deletes the
   *  connection. Routing is kept; contacts already here stay. */
  async disconnect(orgId?: string): Promise<void> {
    await request(
      { method: "DELETE", url: calendly(), timeout: CALENDLY_TIMEOUT_MS },
      orgId
    );
  },
};
