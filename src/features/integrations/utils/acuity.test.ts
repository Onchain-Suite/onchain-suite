import { describe, expect, it } from "vitest";

import type { AcuityErrorCode, AcuityWebhooksState } from "../contracts";
import {
  acuityAccountLine,
  acuityDeliveryErrorCopy,
  acuityErrorMessage,
  acuityErrorText,
  acuityLeftoverText,
  acuityWebhooksCopy,
  appointmentTypeTitle,
  checkAcuityCredentials,
  toAcuityDisconnected,
  toAcuityRouting,
  toAcuityStatus,
} from "./acuity";
import { ConnectionsError } from "./connection-errors";

const EM_DASH = String.fromCharCode(0x2014);

const STATES: AcuityWebhooksState[] = [
  "active",
  "missing",
  "disabled",
  "reconnect_required",
  "unknown",
  "none",
];

const CONNECT_CODES: AcuityErrorCode[] = [
  "ACUITY_INVALID",
  "ACUITY_INVALID_CREDENTIALS",
  "ACUITY_PLAN_REQUIRED",
  "ACUITY_WEBHOOK_LIMIT",
  "ACUITY_WEBHOOK_REJECTED",
  "ACUITY_UNAVAILABLE",
  "ACUITY_CONNECT_IN_PROGRESS",
];

const STATUS = {
  connected: true,
  account: {
    userId: "12345678",
    name: "Ada's Studio",
    plan: "Premium",
    timezone: "Europe/London",
    schedulingPage: "https://app.acuityscheduling.com/schedule.php?owner=1",
  },
  webhooks: [
    { id: "11", event: "appointment.scheduled" },
    { id: "12", event: "appointment.rescheduled" },
  ],
  webhooksState: "active",
  reconnectRequired: false,
  verifiedAt: "2026-12-15T10:00:00.000Z",
  connectedAt: "2026-12-15T09:00:00.000Z",
  deliveries: 4,
  lastDeliveryAt: "2026-12-15T11:00:00.000Z",
  lastError: null,
  lastErrorAt: null,
};

describe("Acuity wire", () => {
  it("reads the API.md status shape as is", () => {
    expect(toAcuityStatus(STATUS)).toEqual(STATUS);
  });

  it("reads an empty or broken body as not connected", () => {
    const s = toAcuityStatus(null);
    expect(s.connected).toBe(false);
    expect(s.webhooksState).toBe("none");
    expect(s.deliveries).toBe(0);
    expect(s.account).toBeNull();
  });

  it("reads a state it does not know as unknown, never as active", () => {
    expect(
      toAcuityStatus({ ...STATUS, webhooksState: "sleepy" }).webhooksState
    ).toBe("unknown");
  });

  it("reads routing with consent modes and numeric type ids", () => {
    const r = toAcuityRouting({
      default: { listId: "seg_1", tags: ["acuity"], consentMode: null },
      appointmentTypes: [
        {
          appointmentTypeId: 42,
          name: "Intro call",
          bookings: 3,
          lastBookingAt: "2026-12-15T11:00:00.000Z",
          listId: null,
          tags: [],
          consentMode: "every_submission",
        },
        { name: "no id" },
      ],
    });
    expect(r.default).toEqual({
      listId: "seg_1",
      tags: ["acuity"],
      consentMode: null,
    });
    expect(r.appointmentTypes).toEqual([
      {
        appointmentTypeId: "42",
        name: "Intro call",
        bookings: 3,
        lastBookingAt: "2026-12-15T11:00:00.000Z",
        listId: null,
        tags: [],
        consentMode: "every_submission",
      },
    ]);
  });

  it("reads the disconnect answer, leftovers included", () => {
    expect(
      toAcuityDisconnected({
        ok: true,
        webhooksRemoved: 1,
        webhooksNotRemoved: ["12", 7],
      })
    ).toEqual({ ok: true, webhooksRemoved: 1, webhooksNotRemoved: ["12"] });
  });
});

describe("Acuity connect form", () => {
  it("trims and accepts a numeric User ID and a key", () => {
    expect(checkAcuityCredentials(" 12345678 ", " abcdef0123456789 ")).toEqual({
      body: { userId: "12345678", apiKey: "abcdef0123456789" },
    });
  });

  it("refuses a User ID with letters", () => {
    expect(checkAcuityCredentials("me@acuity", "abcdef0123456789")).toEqual({
      error: expect.stringMatching(/digits only/),
    });
  });

  it("refuses a short key without repeating it", () => {
    const r = checkAcuityCredentials("1", "sh rt");
    expect(r).toEqual({ error: expect.any(String) });
    expect(JSON.stringify(r)).not.toContain("sh rt");
  });
});

describe("Acuity copy", () => {
  it("has copy for every webhooks state, and only repairs with the key", () => {
    for (const state of STATES) {
      const c = acuityWebhooksCopy({
        webhooksState: state,
        reconnectRequired: false,
      });
      expect(c.title.length).toBeGreaterThan(0);
      expect(c.needsKey).toBe(
        ["missing", "disabled", "reconnect_required"].includes(state)
      );
    }
  });

  it("says unknown is a failed check, not a stopped feed", () => {
    const c = acuityWebhooksCopy({
      webhooksState: "unknown",
      reconnectRequired: false,
    });
    expect(c.title).toBe("Couldn't check just now");
    expect(c.tone).toBe("info");
  });

  it("puts a required reconnect first, whatever the webhooks say", () => {
    expect(
      acuityWebhooksCopy({ webhooksState: "active", reconnectRequired: true })
    ).toMatchObject({ needsKey: true, tone: "warning" });
  });

  it("has plain copy for every connect error in API.md", () => {
    for (const code of [...CONNECT_CODES, "ACUITY_RECONNECT_REQUIRED"]) {
      expect(acuityErrorMessage(code)).toBeTruthy();
    }
    expect(acuityErrorMessage("ACUITY_PLAN_REQUIRED")).toMatch(/Premium/);
    expect(acuityErrorMessage("ACUITY_WEBHOOK_LIMIT")).toMatch(/25/);
    expect(acuityErrorMessage("SOMETHING_ELSE")).toBeNull();
  });

  it("falls back to the server's message for an unknown code", () => {
    expect(
      acuityErrorText(new ConnectionsError("Server words", "NEW_CODE", 400))
    ).toBe("Server words");
    expect(
      acuityErrorText(
        new ConnectionsError("x", "ACUITY_INVALID_CREDENTIALS", 400)
      )
    ).toMatch(/View credentials/);
  });

  it("explains every delivery error and names an unknown one", () => {
    for (const code of [
      "ACUITY_SIGNATURE_INVALID",
      "ACUITY_RECONNECT_REQUIRED",
      "ACUITY_FETCH_NOT_FOUND",
      "ACUITY_NOTIFICATION_INVALID",
      "ACUITY_REFUSED",
      "ACUITY_RETRY",
    ]) {
      expect(acuityDeliveryErrorCopy(code).text).not.toContain(code);
    }
    expect(acuityDeliveryErrorCopy("ACUITY_FETCH_NOT_FOUND").tone).toBe("info");
    expect(acuityDeliveryErrorCopy("ACUITY_SIGNATURE_INVALID").tone).toBe(
      "warning"
    );
    expect(acuityDeliveryErrorCopy("ACUITY_NEW").text).toContain("ACUITY_NEW");
  });

  it("is honest about webhooks a disconnect could not remove", () => {
    expect(
      acuityLeftoverText({
        ok: true,
        webhooksRemoved: 2,
        webhooksNotRemoved: [],
      })
    ).toBeNull();
    const text = acuityLeftoverText({
      ok: true,
      webhooksRemoved: 0,
      webhooksNotRemoved: ["11", "12"],
    });
    expect(text).toContain("2 webhooks");
    expect(text).toContain("11, 12");
  });

  it("names the account and appointment types", () => {
    expect(acuityAccountLine(STATUS.account)).toBe(
      "Premium plan, Europe/London"
    );
    expect(acuityAccountLine(null)).toBeNull();
    expect(appointmentTypeTitle({ appointmentTypeId: "7", name: null })).toBe(
      "Appointment type 7"
    );
  });

  it("never uses an em-dash", () => {
    const all = [
      ...STATES.map((s) =>
        JSON.stringify(
          acuityWebhooksCopy({ webhooksState: s, reconnectRequired: false })
        )
      ),
      ...CONNECT_CODES.map((c) => acuityErrorMessage(c) ?? ""),
    ].join(" ");
    expect(all).not.toContain(EM_DASH);
  });
});
