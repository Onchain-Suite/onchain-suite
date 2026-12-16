import { describe, expect, it } from "vitest";

import type { CalendlyLiveState, CalendlyWebhookState } from "../contracts";
import {
  calendlyErrorMessage,
  calendlyErrorText,
  calendlyWebhookCopy,
  eventTypeTitle,
  toCalendlyRouting,
  toCalendlyStatus,
} from "./calendly";
import { ConnectionsError } from "./connection-errors";

const STATES: CalendlyWebhookState[] = [
  "active",
  "missing",
  "plan_required",
  "permission_denied",
  "scope_missing",
  "error",
];

const hook = (
  state: CalendlyWebhookState,
  live: CalendlyLiveState | null = null
) => ({ state, live });

describe("Calendly wire", () => {
  it("reads the API.md status example", () => {
    const s = toCalendlyStatus({
      configured: true,
      connected: true,
      account: {
        name: "Ada Lovelace",
        userUri: "https://api.calendly.com/users/AAAA",
      },
      webhook: {
        state: "active",
        errorCode: null,
        error: null,
        since: "2026-12-15T10:00:00.000Z",
        live: "active",
      },
      reconnectRequired: false,
      bookings: 12,
      lastBookingAt: "2026-12-15T12:00:00.000Z",
    });
    expect(s).toEqual({
      configured: true,
      connected: true,
      account: {
        name: "Ada Lovelace",
        userUri: "https://api.calendly.com/users/AAAA",
      },
      reconnectRequired: false,
      webhook: {
        state: "active",
        errorCode: null,
        error: null,
        since: "2026-12-15T10:00:00.000Z",
        live: "active",
      },
      bookings: 12,
      lastBookingAt: "2026-12-15T12:00:00.000Z",
    });
  });

  it("reads a reconnect when the server says so", () => {
    expect(
      toCalendlyStatus({ reconnectRequired: true }).reconnectRequired
    ).toBe(true);
  });

  it("never reads a webhook state it does not know as active", () => {
    expect(toCalendlyStatus({ webhook: { state: "new" } }).webhook.state).toBe(
      "error"
    );
    expect(toCalendlyStatus({}).webhook.state).toBe("error");
  });

  it("reads the live check, null when nothing was checked", () => {
    const live = (v: unknown) =>
      toCalendlyStatus({ webhook: { state: "active", live: v } }).webhook.live;
    expect(live("disabled")).toBe("disabled");
    expect(live("gone")).toBe("gone");
    expect(live(null)).toBeNull();
    expect(live(undefined)).toBeNull();
    expect(live("something-new")).toBe("unknown");
  });

  it("reads routing, keeping an event type's null activity", () => {
    const r = toCalendlyRouting({
      default: { listId: "lst_1", tags: ["Calendly"] },
      eventTypes: [
        {
          eventTypeId: "ABCDEF-1234",
          name: "Intro call",
          active: true,
          bookings: 5,
          lastBookingAt: "2026-12-15T12:00:00.000Z",
          listId: null,
          tags: ["Demo"],
        },
        { eventTypeId: "X", active: "yes" },
        { name: "no id" },
      ],
      eventTypesLive: false,
    });
    expect(r.default).toEqual({ listId: "lst_1", tags: ["Calendly"] });
    expect(r.eventTypes.map((t) => t.eventTypeId)).toEqual([
      "ABCDEF-1234",
      "X",
    ]);
    expect(r.eventTypes[1]?.active).toBeNull();
    expect(r.eventTypesLive).toBe(false);
  });
});

describe("Calendly copy", () => {
  it.each(STATES)("says what %s means in plain words", (state) => {
    const c = calendlyWebhookCopy(hook(state));
    expect(c.title.length).toBeGreaterThan(0);
    expect(c.body).not.toMatch(/_/);
  });

  it("offers Try again only when the webhook is not running and was checked", () => {
    expect(calendlyWebhookCopy(hook("active")).canRetry).toBe(false);
    expect(calendlyWebhookCopy(hook("active", "active")).canRetry).toBe(false);
    expect(calendlyWebhookCopy(hook("active", "unknown")).canRetry).toBe(false);
    for (const s of [
      "missing",
      "plan_required",
      "permission_denied",
      "scope_missing",
      "error",
    ] as const)
      expect(calendlyWebhookCopy(hook(s)).canRetry).toBe(true);
  });

  it("offers Try again when Calendly turned the webhook off or deleted it", () => {
    const disabled = calendlyWebhookCopy(hook("active", "disabled"));
    expect(disabled.canRetry).toBe(true);
    expect(disabled.tone).not.toBe("success");
    expect(disabled.body).toMatch(/failed deliveries/);
    const gone = calendlyWebhookCopy(hook("active", "gone"));
    expect(gone.canRetry).toBe(true);
    expect(gone.body).toMatch(/removed at Calendly/);
  });

  it("says unknown honestly, never as active", () => {
    const c = calendlyWebhookCopy(hook("active", "unknown"));
    expect(c.title).toBe("Couldn't check just now");
    expect(c.tone).not.toBe("success");
  });

  it("trusts a live active subscription over a failed retry", () => {
    expect(calendlyWebhookCopy(hook("error", "active")).tone).toBe("success");
  });

  it("explains the paid plan", () => {
    expect(calendlyWebhookCopy(hook("plan_required")).body).toMatch(
      /paid plans/
    );
  });

  it("has plain copy for every backend code", () => {
    for (const code of [
      "CALENDLY_PLAN_REQUIRED",
      "CALENDLY_PERMISSION_DENIED",
      "CALENDLY_SCOPE_MISSING",
      "CALENDLY_API_ERROR",
      "CALENDLY_NOT_CONNECTED",
      "CALENDLY_RECONNECT_REQUIRED",
      "CALENDLY_INVALID",
    ])
      expect(calendlyErrorMessage(code), code).toBeTruthy();
    expect(calendlyErrorMessage("OTHER")).toBeNull();
    expect(calendlyErrorText(new ConnectionsError("Boom", "OTHER", 500))).toBe(
      "Boom"
    );
  });

  it("names an event type without a name by its id", () => {
    expect(
      eventTypeTitle({ eventTypeId: "ABCDEF-1234-5678", name: null })
    ).toBe("Event type ABCDEF-1");
  });
});
