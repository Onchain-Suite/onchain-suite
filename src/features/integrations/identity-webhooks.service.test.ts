import type { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { identityWebhooksService } from "./identity-webhooks.service";

const requestSpy = vi.spyOn(apiClient, "request");

function axiosError(status: number, body: unknown): AxiosError<unknown> {
  return {
    isAxiosError: true,
    message: "Request failed",
    name: "AxiosError",
    response: { data: body, status },
  } as unknown as AxiosError<unknown>;
}

const body = {
  url: "https://api.onchainsuite.com/hook",
  secretSet: true,
  lastReceivedAt: null,
  events: ["user.created"],
};

afterEach(() => {
  requestSpy.mockReset();
});

describe("identityWebhooksService", () => {
  it("GETs the connector's webhook with the org header and unwraps it", async () => {
    requestSpy.mockResolvedValueOnce({
      data: { success: true, data: body },
    } as never);
    await expect(
      identityWebhooksService.get("privy", undefined, "org1")
    ).resolves.toEqual(body);
    expect(requestSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "GET",
        url: "/organization/connections/privy/webhook",
        headers: expect.objectContaining({ "x-org-id": "org1" }),
      })
    );
  });

  // Not deployed yet (or a connector with no webhook): leave the section out.
  it("reads a 404 as no webhook rather than an error", async () => {
    requestSpy.mockRejectedValueOnce(
      axiosError(404, { message: "Cannot GET /api/v1/x" })
    );
    await expect(identityWebhooksService.get("privy")).resolves.toBeNull();
  });

  it("surfaces any other failure", async () => {
    requestSpy.mockRejectedValueOnce(axiosError(500, { message: "boom" }));
    await expect(identityWebhooksService.get("privy")).rejects.toThrow("boom");
  });

  it("PUTs the signing secret and returns the new state", async () => {
    requestSpy.mockResolvedValueOnce({
      data: { success: true, data: body },
    } as never);
    await expect(
      identityWebhooksService.saveSecret(
        "clerk",
        { signingSecret: "whsec_1" },
        "org1"
      )
    ).resolves.toEqual(body);
    expect(requestSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "PUT",
        url: "/organization/connections/clerk/webhook",
        data: { signingSecret: "whsec_1" },
      })
    );
  });

  it("DELETEs the webhook", async () => {
    requestSpy.mockResolvedValueOnce({ data: "" } as never);
    await identityWebhooksService.remove("para", "org1");
    expect(requestSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "DELETE",
        url: "/organization/connections/para/webhook",
      })
    );
  });
});
