import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { emailSettingsService } from "./settings.service";

vi.mock("@/lib/api-client", () => ({
  apiClient: { request: vi.fn() },
}));

const request = vi.mocked(apiClient.request);

const respond = (data: unknown) =>
  request.mockResolvedValueOnce({ data: { success: true, data } } as never);

const sentConfig = () =>
  request.mock.calls[request.mock.calls.length - 1][0] as {
    method: string;
    url: string;
    data?: unknown;
    headers: Record<string, string>;
  };

beforeEach(() => request.mockReset());

describe("emailSettingsService", () => {
  it("reads settings, clamping anything out of range", async () => {
    respond({ body_retention_days: 99, log_retention_days: "x" });
    expect(await emailSettingsService.get("org_1")).toEqual({
      body_retention_days: 30,
      log_retention_days: 365,
    });
    expect(sentConfig()).toMatchObject({
      method: "GET",
      url: "/emails/settings",
    });
  });

  it("patches only what it is given", async () => {
    respond({ body_retention_days: 7, log_retention_days: 365 });
    const saved = await emailSettingsService.update({ body_retention_days: 7 });
    expect(sentConfig()).toMatchObject({
      method: "PATCH",
      url: "/emails/settings",
      data: { body_retention_days: 7 },
    });
    expect(saved.body_retention_days).toBe(7);
  });
});
