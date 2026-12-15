/**
 * Calendly bookings, per onchain-backend `calendly/contracts/calendly.contract.ts`
 * and API.md "Calendly" (onchain-backend PR 1216, 2026-12-15). Connector id
 * `calendly`; settings live under `/organization/integrations/calendly`,
 * OWNER/ADMIN only. Types only.
 */

/**
 * The booking webhook as we last recorded it when creating the subscription.
 * `missing` means connected but no subscription yet (the after-connect step
 * has not run). `plan_required`: Calendly only allows webhooks on paid plans.
 */
export type CalendlyWebhookState =
  | "active"
  | "missing"
  | "plan_required"
  | "permission_denied"
  | "scope_missing"
  | "error";

/**
 * The subscription as Calendly reports it now (`GET
 * /webhook_subscriptions/{uuid}`, 3 s timeout, cached about a minute).
 * `disabled`: Calendly turned it off after a day of failed deliveries.
 * `gone`: deleted at Calendly. Both are fixed by `POST .../webhook`.
 * `unknown`: the check could not be made (cached 15 s); never read it as
 * active or as off.
 */
export type CalendlyLiveState = "active" | "disabled" | "gone" | "unknown";

export interface CalendlyWebhookStatus {
  state: CalendlyWebhookState;
  /** `CALENDLY_PLAN_REQUIRED`, `CALENDLY_PERMISSION_DENIED`,
   *  `CALENDLY_SCOPE_MISSING` or `CALENDLY_API_ERROR`; null when active or
   *  missing. */
  errorCode: string | null;
  /** Calendly's own words, for support; not shown as the headline. */
  error: string | null;
  since: string | null;
  /** Checked live; null when there is no subscription to check or no usable
   *  connection. */
  live: CalendlyLiveState | null;
}

/** `GET .../calendly/status`, also the answer to `POST .../calendly/webhook`. */
export interface CalendlyStatus {
  /** CALENDLY_CLIENT_ID, CALENDLY_CLIENT_SECRET and
   *  CALENDLY_WEBHOOK_SIGNING_KEY are set on this deployment. */
  configured: boolean;
  connected: boolean;
  /** The Calendly user that connected; null only without a connection (it
   *  stays filled while `reconnectRequired` is true). */
  account: { name: string | null; userUri: string | null } | null;
  /** A connection exists but Calendly no longer accepts it (it refused the
   *  refresh token): connect again to repair the webhook or change routing. */
  reconnectRequired: boolean;
  webhook: CalendlyWebhookStatus;
  bookings: number;
  lastBookingAt: string | null;
}

/** Where bookings go: `PUT .../calendly/routing/default` answers this. */
export interface CalendlyRoutingRule {
  listId: string | null;
  tags: string[];
}

/** One event type's rule, ADDED to the default for that type's bookings.
 *  `PUT .../calendly/routing/event-types/:eventTypeId` answers this. */
export interface CalendlyEventTypeRouting extends CalendlyRoutingRule {
  /** The uuid at the end of the event type URI. */
  eventTypeId: string;
  name: string | null;
  /** False for a type Calendly reports inactive; null when only seen in
   *  bookings. */
  active: boolean | null;
  bookings: number;
  lastBookingAt: string | null;
}

/** `GET .../calendly/routing`. */
export interface CalendlyRouting {
  /** Applied to every booking. */
  default: CalendlyRoutingRule;
  eventTypes: CalendlyEventTypeRouting[];
  /** False when Calendly would not list event types (only types seen in
   *  bookings are shown). */
  eventTypesLive: boolean;
}

/** The `code` on a failed Calendly settings call (API.md, 2026-12-15). */
export type CalendlyErrorCode =
  | "CALENDLY_PLAN_REQUIRED"
  | "CALENDLY_PERMISSION_DENIED"
  | "CALENDLY_SCOPE_MISSING"
  | "CALENDLY_API_ERROR"
  | "CALENDLY_NOT_CONNECTED"
  /** 409: a connection exists but was marked invalid, or Calendly refused
   *  the refresh token now; connect again. */
  | "CALENDLY_RECONNECT_REQUIRED"
  | "CALENDLY_INVALID";
