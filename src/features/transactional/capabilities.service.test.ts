import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { capabilitiesService } from "./capabilities.service";

vi.mock("@/lib/api-client", () => ({
  apiClient: { request: vi.fn() },
}));

const request = vi.mocked(apiClient.request);

const respond = (data: unknown) =>
  request.mockResolvedValueOnce({ data: { success: true, data } } as never);

const fail = (status: number, code = "X") =>
  request.mockRejectedValueOnce({
    message: "Request failed",
    response: {
      status,
      data: { success: false, error: { code, message: `${code} message` } },
    },
  });

const sentConfig = () =>
  request.mock.calls[request.mock.calls.length - 1][0] as {
    method: string;
    url: string;
    data?: unknown;
    headers: Record<string, string>;
  };

beforeEach(() => request.mockReset());

describe("capabilitiesService", () => {
  it("probes each part's own endpoint", async () => {
    respond({ data: [] });
    expect(await capabilitiesService.probe("templates")).toBe("available");
    expect(sentConfig()).toMatchObject({
      method: "GET",
      url: "/emails/templates?limit=1",
    });

    fail(404, "NOT_FOUND");
    expect(await capabilitiesService.probe("settings")).toBe("missing");
    expect(sentConfig()).toMatchObject({ url: "/emails/settings" });
  });

  it("probes one-time codes with an empty body, and a refusal still means it exists", async () => {
    fail(422, "VALIDATION_FAILED");
    expect(await capabilitiesService.probe("otp")).toBe("available");
    expect(sentConfig()).toMatchObject({
      method: "POST",
      url: "/emails/otp",
      data: {},
    });
    fail(401, "UNAUTHORIZED");
    expect(await capabilitiesService.probe("otp")).toBe("available");
    fail(404, "NOT_FOUND");
    expect(await capabilitiesService.probe("otp")).toBe("missing");
  });
});
