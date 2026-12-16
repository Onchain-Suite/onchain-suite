import type { LeadRoutingView } from "./lead-routing";

/**
 * Acuity Scheduling bookings, per onchain-backend
 * `acuity/contracts/acuity.contract.ts` and API.md "Acuity Scheduling"
 * (onchain-backend PR 1217, 2026-12-15). Settings live under
 * `/organization/integrations/acuity`, OWNER/ADMIN only. Types only.
 *
 * The workspace pastes its Acuity User ID and API key; the key is stored
 * encrypted and never returned. Acuity's API needs its Premium plan.
 */

/** `POST .../acuity/connect`. Calling it again with the same account repairs
 *  missing webhooks; with a different account it swaps the connection. */
export interface AcuityConnectBody {
  /** Acuity's numeric User ID (digits only, up to 20). */
  userId: string;
  /** Up to 200 characters. A secret: never echoed back by the server. */
  apiKey: string;
}

export interface AcuityAccount {
  /** The numeric user id that was entered. */
  userId: string;
  /** Business name from Acuity's `GET /me`. */
  name: string | null;
  /** Plan name as Acuity reports it, e.g. "Premium". */
  plan: string | null;
  timezone: string | null;
  schedulingPage: string | null;
}

export interface AcuityWebhook {
  /** Acuity's webhook id. */
  id: string;
  /** `appointment.scheduled` or `appointment.rescheduled`. */
  event: string;
}

/**
 * Checked against Acuity (`GET /webhooks`, 3 s timeout, cached a minute):
 * - `active`: both webhooks exist, point at us and are active;
 * - `missing`: one is gone or points elsewhere (connect again to repair);
 * - `disabled`: Acuity disabled one after repeated failures (connect again);
 * - `reconnect_required`: Acuity no longer accepts the stored key (it was
 *   regenerated, or the plan lost API access). Deliveries meanwhile answer
 *   500 so Acuity keeps retrying them;
 * - `unknown`: Acuity could not be asked just now. Never read it as on or
 *   off;
 * - `none`: not connected.
 */
export type AcuityWebhooksState =
  "active" | "missing" | "disabled" | "reconnect_required" | "unknown" | "none";

/** `GET .../acuity/status`, also the answer to `POST .../acuity/connect`. */
export interface AcuityStatus {
  connected: boolean;
  account: AcuityAccount | null;
  webhooks: AcuityWebhook[];
  webhooksState: AcuityWebhooksState;
  /** True when the stored key stopped working (see `webhooksState`). */
  reconnectRequired: boolean;
  /** When the webhooks were last confirmed at Acuity; null when unknown. */
  verifiedAt: string | null;
  connectedAt: string | null;
  /** Leads stored: new bookings and reschedules (duplicates, refused and
   *  failed deliveries excluded). Reset by a disconnect. */
  deliveries: number;
  lastDeliveryAt: string | null;
  /** Code of the last refused or failed delivery (see
   *  `AcuityDeliveryErrorCode`), cleared by the next stored booking. */
  lastError: string | null;
  lastErrorAt: string | null;
}

/** One appointment type's rule, ADDED to the default for its bookings.
 *  `PUT .../acuity/appointment-types/:appointmentTypeId` answers this. */
export interface AcuityAppointmentType extends LeadRoutingView {
  /** Acuity's numeric appointment type id. */
  appointmentTypeId: string;
  /** Type name from the last booking; null until one arrives. */
  name: string | null;
  /** New bookings stored for this type (reschedules are not counted). */
  bookings: number;
  lastBookingAt: string | null;
}

/** `GET .../acuity/routing`. A type appears with its first booking. */
export interface AcuityRouting {
  /** Applies to every booking. `PUT .../acuity/routing` answers this. */
  default: LeadRoutingView;
  /** Most recent booking first. */
  appointmentTypes: AcuityAppointmentType[];
}

/** `DELETE .../acuity`. Routing is kept. */
export interface AcuityDisconnected {
  ok: true;
  /** Webhooks deleted at Acuity. */
  webhooksRemoved: number;
  /** Ids Acuity would not delete (the key was revoked): remove them in
   *  Acuity yourself. */
  webhooksNotRemoved: string[];
}

/** The `code` on a failed Acuity settings call (API.md, 2026-12-15). */
export type AcuityErrorCode =
  /** 400: malformed body, or a non-numeric appointment type id. */
  | "ACUITY_INVALID"
  /** 400: Acuity answered 401 to the User ID and key. */
  | "ACUITY_INVALID_CREDENTIALS"
  /** 400: Acuity answered 403 (no API on the plan, or a staff key). */
  | "ACUITY_PLAN_REQUIRED"
  /** 400: the account already has Acuity's maximum of 25 webhooks. */
  | "ACUITY_WEBHOOK_LIMIT"
  /** 400: Acuity refused our webhook URL. */
  | "ACUITY_WEBHOOK_REJECTED"
  /** 502: Acuity timed out, rate limited or failed. */
  | "ACUITY_UNAVAILABLE"
  /** 409: another connect or disconnect is running for this workspace. */
  | "ACUITY_CONNECT_IN_PROGRESS";

/** What `lastError` can hold: why the last booking delivery was refused or
 *  failed (API.md "POST /integrations/acuity/webhooks/:token"). */
export type AcuityDeliveryErrorCode =
  | "ACUITY_SIGNATURE_INVALID"
  | "ACUITY_RECONNECT_REQUIRED"
  | "ACUITY_FETCH_NOT_FOUND"
  | "ACUITY_NOTIFICATION_INVALID"
  | "ACUITY_REFUSED"
  | "ACUITY_RETRY";
