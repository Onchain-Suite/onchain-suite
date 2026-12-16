import { isJsonObject } from "@/lib/utils";

import type {
  AcuityAccount,
  AcuityAppointmentType,
  AcuityConnectBody,
  AcuityDisconnected,
  AcuityRouting,
  AcuityStatus,
  AcuityWebhooksState,
} from "../contracts";
import { ConnectionsError } from "./connection-errors";
import {
  toCount,
  toLeadRoutingView,
  toNullableString as str,
} from "./lead-routing";

/* Acuity Scheduling: reading the server's answers, checking the connect
 * form, and saying what each state and code means. Pure: no React, no
 * network. */

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

const WEBHOOKS_STATES: readonly AcuityWebhooksState[] = [
  "active",
  "missing",
  "disabled",
  "reconnect_required",
  "unknown",
  "none",
];

/** A state this app does not know reads as `unknown`: never claim bookings
 *  flow, or stopped, on a guess. */
const toWebhooksState = (v: unknown): AcuityWebhooksState =>
  WEBHOOKS_STATES.find((s) => s === v) ?? "unknown";

function toAccount(raw: unknown): AcuityAccount | null {
  if (!isJsonObject(raw)) return null;
  return {
    userId: typeof raw.userId === "string" ? raw.userId : "",
    name: str(raw.name),
    plan: str(raw.plan),
    timezone: str(raw.timezone),
    schedulingPage: str(raw.schedulingPage),
  };
}

/** The status body; anything missing reads as not connected, no bookings. */
export function toAcuityStatus(raw: unknown): AcuityStatus {
  const r = isJsonObject(raw) ? raw : {};
  const connected = r.connected === true;
  return {
    connected,
    account: toAccount(r.account),
    webhooks: arr(r.webhooks).flatMap((w) =>
      isJsonObject(w) && typeof w.id === "string"
        ? [{ id: w.id, event: typeof w.event === "string" ? w.event : "" }]
        : []
    ),
    webhooksState: connected ? toWebhooksState(r.webhooksState) : "none",
    reconnectRequired: r.reconnectRequired === true,
    verifiedAt: str(r.verifiedAt),
    connectedAt: str(r.connectedAt),
    deliveries: toCount(r.deliveries),
    lastDeliveryAt: str(r.lastDeliveryAt),
    lastError: str(r.lastError),
    lastErrorAt: str(r.lastErrorAt),
  };
}

export function toAcuityAppointmentType(
  raw: unknown
): AcuityAppointmentType | null {
  if (!isJsonObject(raw)) return null;
  const id = raw.appointmentTypeId;
  const appointmentTypeId =
    typeof id === "string" ? id : typeof id === "number" ? String(id) : null;
  if (!appointmentTypeId) return null;
  return {
    appointmentTypeId,
    name: str(raw.name),
    bookings: toCount(raw.bookings),
    lastBookingAt: str(raw.lastBookingAt),
    ...toLeadRoutingView(raw),
  };
}

export function toAcuityRouting(raw: unknown): AcuityRouting {
  const r = isJsonObject(raw) ? raw : {};
  return {
    default: toLeadRoutingView(r.default),
    appointmentTypes: arr(r.appointmentTypes).flatMap((t) => {
      const type = toAcuityAppointmentType(t);
      return type ? [type] : [];
    }),
  };
}

export function toAcuityDisconnected(raw: unknown): AcuityDisconnected {
  const r = isJsonObject(raw) ? raw : {};
  return {
    ok: true,
    webhooksRemoved: toCount(r.webhooksRemoved),
    webhooksNotRemoved: arr(r.webhooksNotRemoved).filter(
      (id): id is string => typeof id === "string"
    ),
  };
}

/** The backend's own checks on the connect form (trimmed). */
const USER_ID = /^[0-9]{1,20}$/;
const API_KEY = /^[\x21-\x7e]{8,200}$/;

/** The connect body, trimmed, or what to fix first. */
export function checkAcuityCredentials(
  userId: string,
  apiKey: string
): { body: AcuityConnectBody } | { error: string } {
  const id = userId.trim();
  const key = apiKey.trim();
  if (!USER_ID.test(id)) {
    return { error: "The User ID is a number, digits only." };
  }
  if (!API_KEY.test(key)) {
    return {
      error:
        "That doesn't look like an Acuity API key. Copy it again from Acuity, with no spaces.",
    };
  }
  return { body: { userId: id, apiKey: key } };
}

export type AcuityTone = "success" | "info" | "warning";

export interface AcuityWebhooksCopy {
  tone: AcuityTone;
  title: string;
  body: string;
  /** Offer "Enter API key again": connecting again repairs the webhooks. */
  needsKey: boolean;
}

const WEBHOOKS_COPY: Record<AcuityWebhooksState, AcuityWebhooksCopy> = {
  active: {
    tone: "success",
    title: "Receiving bookings",
    body: "New bookings and reschedules reach us as they happen.",
    needsKey: false,
  },
  missing: {
    tone: "warning",
    title: "Bookings aren't flowing",
    body: "One of our webhooks is gone from Acuity or points somewhere else. Enter your API key again to repair it.",
    needsKey: true,
  },
  disabled: {
    tone: "warning",
    title: "Acuity turned bookings off",
    body: "Acuity switched off one of our webhooks after repeated failed deliveries. Enter your API key again to switch it back on.",
    needsKey: true,
  },
  reconnect_required: {
    tone: "warning",
    title: "Acuity no longer accepts your API key",
    body: "The key was regenerated, or the plan lost API access. Enter the new key to reconnect. Acuity keeps retrying new bookings meanwhile, so they land once you do.",
    needsKey: true,
  },
  unknown: {
    tone: "info",
    title: "Couldn't check just now",
    body: "Acuity didn't answer when we checked whether bookings are flowing. They may still be arriving. Check again in a minute.",
    needsKey: false,
  },
  none: {
    tone: "info",
    title: "Not connected",
    body: "Connect Acuity to start receiving bookings.",
    needsKey: false,
  },
};

/** What the webhooks state means, in plain words. A required reconnect
 *  wins whatever the webhooks say: the key is what is broken. */
export function acuityWebhooksCopy(
  status: Pick<AcuityStatus, "webhooksState" | "reconnectRequired">
): AcuityWebhooksCopy {
  return status.reconnectRequired
    ? WEBHOOKS_COPY.reconnect_required
    : WEBHOOKS_COPY[status.webhooksState];
}

const RECONNECT_TEXT =
  "Acuity no longer accepts the saved API key. Enter the new key to reconnect.";

/** What a failed Acuity settings call means, per backend code. Null for a
 *  code with no copy of its own: show the server's message then. */
export function acuityErrorMessage(code: string): string | null {
  switch (code) {
    case "ACUITY_INVALID":
      return "Check the User ID: it's the number Acuity shows next to your API key, digits only.";
    case "ACUITY_INVALID_CREDENTIALS":
      return "Acuity didn't accept this User ID and API key. Copy both again from Integrations > API > View credentials.";
    case "ACUITY_PLAN_REQUIRED":
      return "Acuity refused API access. Its API needs the Premium plan and the account owner's key, not a staff member's.";
    case "ACUITY_WEBHOOK_LIMIT":
      return "This Acuity account already has the most webhooks Acuity allows (25). Remove one in Acuity, then connect again.";
    case "ACUITY_WEBHOOK_REJECTED":
      return "Acuity refused the address we asked it to send bookings to. Try again in a minute; if it keeps happening, contact support.";
    case "ACUITY_UNAVAILABLE":
      return "Acuity couldn't be reached just now. Try again in a minute.";
    case "ACUITY_CONNECT_IN_PROGRESS":
      return "Acuity is already being connected or disconnected for this workspace. Try again in a moment.";
    case "ACUITY_RECONNECT_REQUIRED":
      return RECONNECT_TEXT;
    default:
      return null;
  }
}

/** A failed Acuity call as copy: ours for a known code, else the server's.
 *  Never includes what was typed: the key is a secret. */
export function acuityErrorText(e: unknown): string {
  if (e instanceof ConnectionsError) {
    return acuityErrorMessage(e.code) ?? e.message;
  }
  return e instanceof Error ? e.message : "Something went wrong.";
}

export interface AcuityDeliveryCopy {
  /** `info` for a booking skipped on purpose or retried by Acuity. */
  tone: "info" | "warning";
  text: string;
}

/** Why the last booking delivery was refused or failed, from `lastError`. */
export function acuityDeliveryErrorCopy(code: string): AcuityDeliveryCopy {
  switch (code) {
    case "ACUITY_SIGNATURE_INVALID":
      return {
        tone: "warning",
        text: "A delivery's signature didn't match your API key. If you regenerated the key in Acuity, enter the new one.",
      };
    case "ACUITY_RECONNECT_REQUIRED":
      return { tone: "warning", text: RECONNECT_TEXT };
    case "ACUITY_FETCH_NOT_FOUND":
      return {
        tone: "info",
        text: "A booking was canceled or gone from Acuity by the time we read it, so it was skipped.",
      };
    case "ACUITY_NOTIFICATION_INVALID":
      return {
        tone: "warning",
        text: "Acuity sent a delivery we couldn't read, so it was skipped.",
      };
    case "ACUITY_REFUSED":
      return {
        tone: "warning",
        text: "A booking was refused when we tried to save it as a contact.",
      };
    case "ACUITY_RETRY":
      return {
        tone: "info",
        text: "A booking couldn't be saved just now. Acuity sends it again on its own.",
      };
    default:
      return {
        tone: "warning",
        text: `The last booking delivery failed (${code}).`,
      };
  }
}

/** What a disconnect left behind at Acuity, or null when it was clean. */
export function acuityLeftoverText(d: AcuityDisconnected): string | null {
  const n = d.webhooksNotRemoved.length;
  if (n === 0) return null;
  return `Acuity wouldn't let us remove ${n === 1 ? "one webhook" : `${n} webhooks`} (id ${d.webhooksNotRemoved.join(", ")}). Nothing more arrives here, but ${n === 1 ? "it still counts" : "they still count"} toward Acuity's limit of 25. Remove ${n === 1 ? "it" : "them"} in Acuity.`;
}

/** An appointment type's display name: its own, else its id. */
export const appointmentTypeTitle = (
  t: Pick<AcuityAppointmentType, "appointmentTypeId" | "name">
): string => t.name ?? `Appointment type ${t.appointmentTypeId}`;

/** "Premium plan, Europe/London", from what Acuity told us. */
export function acuityAccountLine(a: AcuityAccount | null): string | null {
  if (!a) return null;
  const parts = [a.plan ? `${a.plan} plan` : null, a.timezone].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}
