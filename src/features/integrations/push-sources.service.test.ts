import type { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { pushSourcesService } from "./push-sources.service";

const requestSpy = vi.spyOn(apiClient, "request");

function axiosError(status: number, body: unknown): AxiosError<unknown> {
  return {
    isAxiosError: true,
    message: "Request failed",
    name: "AxiosError",
    response: { data: body, status },
  } as unknown as AxiosError<unknown>;
}

const wire = {
  source: "webhook",
  lastDeliveryAt: "2026-12-11T11:55:00Z",
  deliveryCount: 3,
  lastReceived: 2,
  lastAccepted: 2,
  lastSkipped: 0,
  lastTestAt: null,
  lastTestReceived: 0,
  lastTestAccepted: 0,
  lastTestSkipped: 0,
};

afterEach(() => requestSpy.mockReset());

describe("pushSourcesService.status", () => {
  it("reads the list with the org header and a timeout", async () => {
    requestSpy.mockResolvedValueOnce({ data: { success: true, data: [wire] } });
    expect(await pushSourcesService.status(undefined, "org_1")).toEqual([wire]);
    expect(requestSpy.mock.calls.at(-1)?.[0]).toMatchObject({
      method: "GET",
      url: "/organization/integrations/push-sources/status",
      timeout: 15_000,
      headers: expect.objectContaining({ "x-org-id": "org_1" }),
    });
  });

  it("reads a server without the route (404) as null", async () => {
    requestSpy.mockRejectedValueOnce(
      axiosError(404, { message: "Cannot GET /x" })
    );
    expect(await pushSourcesService.status(undefined, "org_1")).toBeNull();
  });

  it("throws other failures", async () => {
    requestSpy.mockRejectedValueOnce(axiosError(500, { message: "boom" }));
    await expect(pushSourcesService.status(undefined, "org_1")).rejects.toThrow(
      "boom"
    );
  });
});
