import type { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { calendlyService } from "./calendly.service";

const requestSpy = vi.spyOn(apiClient, "request");
const ok = (data: unknown) => ({ data: { success: true, data } });
const lastCall = () => requestSpy.mock.calls.at(-1)?.[0];

afterEach(() => requestSpy.mockReset());

describe("calendlyService", () => {
  it("reads the status with the org header and unwraps the envelope", async () => {
    requestSpy.mockResolvedValueOnce(
      ok({ connected: true, webhook: { state: "active" }, bookings: 3 })
    );
    await expect(
      calendlyService.status(undefined, "org_1")
    ).resolves.toMatchObject({
      connected: true,
      webhook: { state: "active" },
      bookings: 3,
    });
    expect(lastCall()).toMatchObject({
      method: "GET",
      url: "/organization/integrations/calendly/status",
      headers: expect.objectContaining({ "x-org-id": "org_1" }),
    });
  });

  it("retries the webhook with a POST", async () => {
    requestSpy.mockResolvedValueOnce(ok({ webhook: { state: "active" } }));
    await calendlyService.retryWebhook("org_1");
    expect(lastCall()).toMatchObject({
      method: "POST",
      url: "/organization/integrations/calendly/webhook",
    });
  });

  it("saves the default and an event type at their own URLs", async () => {
    requestSpy.mockResolvedValueOnce(ok({ listId: null, tags: ["Calendly"] }));
    await expect(
      calendlyService.saveDefault({ listId: null, tags: ["Calendly"] }, "o")
    ).resolves.toEqual({ listId: null, tags: ["Calendly"] });
    expect(lastCall()).toMatchObject({
      method: "PUT",
      url: "/organization/integrations/calendly/routing/default",
    });

    requestSpy.mockResolvedValueOnce(
      ok({ eventTypeId: "ABC", listId: "l1", tags: [] })
    );
    await calendlyService.saveEventType("ABC", { listId: "l1", tags: [] }, "o");
    expect(lastCall()).toMatchObject({
      method: "PUT",
      url: "/organization/integrations/calendly/routing/event-types/ABC",
      data: { listId: "l1", tags: [] },
    });
  });

  it("keeps the backend's code when Calendly refuses the webhook", async () => {
    requestSpy.mockRejectedValueOnce({
      isAxiosError: true,
      message: "Request failed",
      name: "AxiosError",
      response: {
        status: 422,
        data: { error: { code: "CALENDLY_PLAN_REQUIRED", message: "upgrade" } },
      },
    } as unknown as AxiosError<unknown>);
    await expect(calendlyService.retryWebhook("o")).rejects.toMatchObject({
      code: "CALENDLY_PLAN_REQUIRED",
      status: 422,
    });
  });
});
