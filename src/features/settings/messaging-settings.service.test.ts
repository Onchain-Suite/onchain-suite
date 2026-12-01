import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { messagingSettingsService } from "./messaging-settings.service";

vi.mock("@/lib/api-client", () => ({
  apiClient: { request: vi.fn() },
}));

const request = vi.mocked(apiClient.request);

const httpError = (status: number) =>
  new AxiosError("fail", "ERR", undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { message: `status ${status}` },
  });

describe("messagingSettingsService frequency cap", () => {
  beforeEach(() => request.mockReset());

  it("reads the cap out of the envelope", async () => {
    request.mockResolvedValueOnce({
      data: {
        success: true,
        data: { enabled: true, maxPerContact: 4, windowDays: 10 },
      },
    });
    await expect(
      messagingSettingsService.getFrequencyCap("org")
    ).resolves.toEqual({ enabled: true, maxPerContact: 4, windowDays: 10 });
    expect(request.mock.calls[0][0]).toMatchObject({
      method: "GET",
      url: "/organization/settings/frequency-cap",
    });
  });

  it("is null on a backend without the route, so the card hides", async () => {
    request.mockRejectedValueOnce(httpError(404));
    await expect(
      messagingSettingsService.getFrequencyCap("org")
    ).resolves.toBeNull();
  });

  it("still fails on other errors", async () => {
    request.mockRejectedValueOnce(httpError(500));
    await expect(
      messagingSettingsService.getFrequencyCap("org")
    ).rejects.toThrow("status 500");
  });

  it("PUTs only the fields given", async () => {
    request.mockResolvedValueOnce({
      data: { enabled: false, maxPerContact: 3, windowDays: 7 },
    });
    await messagingSettingsService.updateFrequencyCap(
      { enabled: false },
      "org"
    );
    expect(request.mock.calls[0][0]).toMatchObject({
      method: "PUT",
      url: "/organization/settings/frequency-cap",
      data: { enabled: false },
    });
  });
});
