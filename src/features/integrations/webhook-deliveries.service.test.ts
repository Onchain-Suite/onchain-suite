import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { webhookDeliveriesService } from "./webhook-deliveries.service";

vi.mock("@/lib/api-client", () => ({
  apiClient: { request: vi.fn() },
}));

const request = vi.mocked(apiClient.request);

const respond = (data: unknown) =>
  request.mockResolvedValueOnce({ data: { success: true, data } } as never);

describe("webhookDeliveriesService", () => {
  beforeEach(() => request.mockReset());

  it("lists an endpoint's deliveries with the filter, bounded and cancellable", async () => {
    respond({ deliveries: [], retentionDays: 14 });
    const controller = new AbortController();
    await webhookDeliveriesService.listDeliveries(
      "wh_1",
      { outcome: "failed", signal: controller.signal },
      "org_1"
    );
    const [[config]] = request.mock.calls;
    expect(config).toMatchObject({
      method: "GET",
      url: "/developer/webhooks/wh_1/deliveries",
      params: { outcome: "failed" },
      signal: controller.signal,
    });
    expect(config.timeout).toBeGreaterThan(0);
    expect(config.headers).toMatchObject({ "x-org-id": "org_1" });
  });

  it("reads stats for the window", async () => {
    respond({ windowHours: 24, endpoints: [] });
    await expect(webhookDeliveriesService.stats(24, "org_1")).resolves.toEqual({
      windowHours: 24,
      endpoints: [],
    });
    expect(request.mock.calls[0][0]).toMatchObject({
      url: "/developer/webhooks/stats",
      params: { hours: 24 },
    });
  });

  it("replays one attempt and reports a failing endpoint as a result", async () => {
    respond({ ok: false, status: 503, error: "Your endpoint answered 503." });
    await expect(
      webhookDeliveriesService.replay("wh_1", "att_1", "org_1")
    ).resolves.toEqual({
      ok: false,
      status: 503,
      error: "Your endpoint answered 503.",
    });
    const [[config]] = request.mock.calls;
    expect(config).toMatchObject({
      method: "POST",
      url: "/developer/webhooks/wh_1/deliveries/att_1/replay",
    });
    // A replay waits on the customer's endpoint (10s on the server).
    expect(config.timeout).toBeGreaterThanOrEqual(15_000);
  });

  it("rolls the secret and returns the new one", async () => {
    respond({
      id: "wh_1",
      url: "https://api.example.com/hooks",
      events: ["contact.created"],
      status: "active",
      secretHint: "whsec_••••abcd",
      lastDeliveryAt: null,
      lastDeliveryStatus: null,
      failureCount: 0,
      createdAt: "2026-12-01T00:00:00.000Z",
      secret: "whsec_new_secret_abcd",
    });
    const out = await webhookDeliveriesService.rollSecret("wh_1", "org_1");
    expect(request.mock.calls[0][0]).toMatchObject({
      method: "POST",
      url: "/developer/webhooks/wh_1/roll-secret",
    });
    expect(out.secret).toBe("whsec_new_secret_abcd");
    expect(out.secretHint).toBe("whsec_••••abcd");
  });
});
