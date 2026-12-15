import { isJsonObject } from "@/lib/utils";

import type {
  CalendlyEventTypeRouting,
  CalendlyLiveState,
  CalendlyRouting,
  CalendlyStatus,
  CalendlyWebhookState,
  CalendlyWebhookStatus,
} from "../contracts";
import { ConnectionsError } from "./connection-errors";
import {
  toCount,
  toNullableString as str,
  toRoutingRule,
} from "./lead-routing";

/* Calendly: reading the server's answers and saying what the webhook state
 * and error codes mean. Pure: no React, no network. */

const WEBHOOK_STATES: readonly CalendlyWebhookState[] = [
  "active",
  "missing",
  "plan_required",
  "permission_denied",
  "scope_missing",
  "error",
];

/** A recorded state this app does not know reads as `error`: never claim
 *  bookings flow on a guess. */
const toWebhookState = (v: unknown): CalendlyWebhookState =>
  WEBHOOK_STATES.find((s) => s === v) ?? "error";

const LIVE_STATES: readonly CalendlyLiveState[] = [
  "active",
  "disabled",
  "gone",
  "unknown",
];

/** The live check: null when nothing was checked, and any value this app
 *  does not know reads as `unknown`. */
const toLiveState = (v: unknown): CalendlyLiveState | null =>
  v === null || v === undefined
    ? null
    : (LIVE_STATES.find((s) => s === v) ?? "unknown");

/** The status body; anything missing reads as not connected, no bookings. */
export function toCalendlyStatus(raw: unknown): CalendlyStatus {
  const r = isJsonObject(raw) ? raw : {};
  const account = isJsonObject(r.account) ? r.account : null;
  const webhook = isJsonObject(r.webhook) ? r.webhook : {};
  return {
    configured: r.configured === true,
    connected: r.connected === true,
    account: account
      ? { name: str(account.name), userUri: str(account.userUri) }
      : null,
    reconnectRequired: r.reconnectRequired === true,
    webhook: {
      state: toWebhookState(webhook.state),
      errorCode: str(webhook.errorCode),
      error: str(webhook.error),
      since: str(webhook.since),
      live: toLiveState(webhook.live),
    },
    bookings: toCount(r.bookings),
    lastBookingAt: str(r.lastBookingAt),
  };
}

export function toCalendlyEventType(
  raw: unknown
): CalendlyEventTypeRouting | null {
  if (!isJsonObject(raw) || typeof raw.eventTypeId !== "string") return null;
  return {
    eventTypeId: raw.eventTypeId,
    name: str(raw.name),
    active: typeof raw.active === "boolean" ? raw.active : null,
    bookings: toCount(raw.bookings),
    lastBookingAt: str(raw.lastBookingAt),
    ...toRoutingRule(raw),
  };
}

export function toCalendlyRouting(raw: unknown): CalendlyRouting {
  const r = isJsonObject(raw) ? raw : {};
  const list = Array.isArray(r.eventTypes) ? r.eventTypes : [];
  return {
    default: toRoutingRule(r.default),
    eventTypes: list.flatMap((e) => {
      const t = toCalendlyEventType(e);
      return t ? [t] : [];
    }),
    eventTypesLive: r.eventTypesLive !== false,
  };
}

export type WebhookTone = "success" | "info" | "warning" | "destructive";

export interface WebhookCopy {
  tone: WebhookTone;
  title: string;
  body: string;
  /** Offer "Try again" (`POST .../calendly/webhook`). */
  canRetry: boolean;
}

const RECEIVING: WebhookCopy = {
  tone: "success",
  title: "Receiving bookings",
  body: "New and canceled bookings reach us as they happen.",
  canRetry: false,
};

/** What each recorded state means when it is not running. */
const STATE_COPY: Record<
  Exclude<CalendlyWebhookState, "active">,
  WebhookCopy
> = {
  missing: {
    tone: "info",
    title: "Bookings aren't flowing yet",
    body: "We set this up right after you connect. If this message stays, try again.",
    canRetry: true,
  },
  plan_required: {
    tone: "warning",
    title: "Calendly needs a paid plan for this",
    body: "Calendly only sends bookings to other apps on its paid plans. Upgrade the Calendly account you connected, then try again.",
    canRetry: true,
  },
  permission_denied: {
    tone: "warning",
    title: "Calendly didn't allow it",
    body: "This Calendly user isn't allowed to send bookings to other apps. Ask your Calendly owner or an admin for that permission, then try again.",
    canRetry: true,
  },
  scope_missing: {
    tone: "warning",
    title: "A permission is missing",
    body: "The connection didn't include permission to receive bookings. Try again; if it stays, disconnect and connect Calendly again, approving every permission.",
    canRetry: true,
  },
  error: {
    tone: "destructive",
    title: "Bookings aren't flowing",
    body: "Calendly didn't accept our request to send bookings here. Try again in a minute.",
    canRetry: true,
  },
};

/** What the live check says about a subscription we recorded as active. */
const LIVE_COPY: Record<Exclude<CalendlyLiveState, "active">, WebhookCopy> = {
  disabled: {
    tone: "warning",
    title: "Calendly turned bookings off",
    body: "Calendly stopped sending bookings here after a day of failed deliveries. Try again to switch them back on.",
    canRetry: true,
  },
  gone: {
    tone: "warning",
    title: "Bookings aren't flowing",
    body: "The connection that sends bookings here was removed at Calendly. Try again to set it up again.",
    canRetry: true,
  },
  unknown: {
    tone: "info",
    title: "Couldn't check just now",
    body: "Calendly didn't answer when we checked whether bookings are flowing. They may still be arriving. Check again in a minute.",
    canRetry: false,
  },
};

/**
 * What the booking webhook means, in plain words. The live check wins when
 * it has something to say: a subscription Calendly reports active is
 * receiving (a failed retry keeps the working one), and one Calendly turned
 * off or deleted needs repair whatever we recorded. Otherwise the recorded
 * state speaks.
 */
export function calendlyWebhookCopy(
  webhook: Pick<CalendlyWebhookStatus, "state" | "live">
): WebhookCopy {
  const { state, live } = webhook;
  if (live === "active") return RECEIVING;
  if (live === "disabled" || live === "gone") return LIVE_COPY[live];
  if (state !== "active") return STATE_COPY[state];
  return live === "unknown" ? LIVE_COPY.unknown : RECEIVING;
}

/** What a failed Calendly call means, per backend code. Null for a code with
 *  no copy of its own: show the server's message then. */
export function calendlyErrorMessage(code: string): string | null {
  switch (code) {
    case "CALENDLY_PLAN_REQUIRED":
      return STATE_COPY.plan_required.body;
    case "CALENDLY_PERMISSION_DENIED":
      return STATE_COPY.permission_denied.body;
    case "CALENDLY_SCOPE_MISSING":
      return STATE_COPY.scope_missing.body;
    case "CALENDLY_API_ERROR":
      return STATE_COPY.error.body;
    case "CALENDLY_RECONNECT_REQUIRED":
      return "Your Calendly sign-in has expired. Reconnect Calendly to keep managing bookings.";
    case "CALENDLY_NOT_CONNECTED":
      return "Calendly isn't connected to this workspace any more. Connect it again.";
    case "CALENDLY_INVALID":
      return "That change wasn't accepted. Check the list still exists and each tag is under 64 characters.";
    default:
      return null;
  }
}

/** A failed Calendly call as copy: ours for a known code, else the server's. */
export function calendlyErrorText(e: unknown): string {
  if (e instanceof ConnectionsError) {
    return calendlyErrorMessage(e.code) ?? e.message;
  }
  return e instanceof Error ? e.message : "Something went wrong.";
}

/** An event type's display name: its own, else a short form of its id. */
export const eventTypeTitle = (
  t: Pick<CalendlyEventTypeRouting, "eventTypeId" | "name">
): string => t.name ?? `Event type ${t.eventTypeId.slice(0, 8)}`;
