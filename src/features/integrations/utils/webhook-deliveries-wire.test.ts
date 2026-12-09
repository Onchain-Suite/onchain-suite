import { describe, expect, it } from "vitest";

import { toDeliveryPage, toWebhookStats } from "./webhook-deliveries-wire";

describe("toDeliveryPage", () => {
  it("reads the backend's attempts", () => {
    const page = toDeliveryPage({
      deliveries: [
        {
          id: "a1",
          deliveryId: "d1",
          event: "contact.created",
          trigger: "replay",
          attempt: 3,
          ok: false,
          statusCode: 500,
          durationMs: 120,
          error: "Your endpoint answered 500. Expected a 2xx.",
          request: '{"id":"d1"}',
          response: "boom",
          createdAt: "2026-12-09T10:00:00.000Z",
        },
        { nope: true },
      ],
      retentionDays: 14,
    });
    expect(page.retentionDays).toBe(14);
    expect(page.deliveries).toEqual([
      {
        id: "a1",
        deliveryId: "d1",
        event: "contact.created",
        trigger: "replay",
        attempt: 3,
        ok: false,
        statusCode: 500,
        durationMs: 120,
        error: "Your endpoint answered 500. Expected a 2xx.",
        request: '{"id":"d1"}',
        response: "boom",
        createdAt: "2026-12-09T10:00:00.000Z",
      },
    ]);
  });

  // A timeout has no status and no answer: null, not 0.
  it("keeps an unanswered attempt's status and timing unknown", () => {
    const [d] = toDeliveryPage({
      deliveries: [
        {
          id: "a1",
          ok: false,
          statusCode: null,
          durationMs: null,
          trigger: "?",
        },
      ],
    }).deliveries;
    expect(d.statusCode).toBeNull();
    expect(d.durationMs).toBeNull();
    expect(d.trigger).toBe("event");
    expect(d.attempt).toBe(1);
  });
});

describe("toWebhookStats", () => {
  it("reads per-endpoint health and keeps an unknown rate null", () => {
    const stats = toWebhookStats({
      windowHours: 24,
      endpoints: [
        {
          endpointId: "wh_1",
          attempts: 10,
          succeeded: 9,
          failed: 1,
          successRate: 0.9,
          avgDurationMs: 200,
          lastAttemptAt: "2026-12-09T10:00:00Z",
        },
        {
          endpointId: "wh_2",
          attempts: 0,
          succeeded: 0,
          failed: 0,
          successRate: null,
          avgDurationMs: null,
          lastAttemptAt: null,
        },
        { endpointId: "wh_3", successRate: 7 },
      ],
    });
    expect(stats.windowHours).toBe(24);
    expect(stats.endpoints.map((e) => e.successRate)).toEqual([
      0.9,
      null,
      null,
    ]);
  });

  it("tolerates an empty answer", () => {
    expect(toWebhookStats(null)).toEqual({ windowHours: 24, endpoints: [] });
  });
});
