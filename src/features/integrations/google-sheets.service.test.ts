import type { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import {
  googleSheetsService,
  SHEETS_OAUTH_UNAVAILABLE,
  toGoogleSheetsConfig,
  toGoogleSheetsOauthStatus,
  toGoogleSheetsPickerToken,
} from "./google-sheets.service";
import { ConnectionsError } from "./utils/connection-errors";

function axiosError(status: number, body: unknown): AxiosError<unknown> {
  return {
    isAxiosError: true,
    message: "Request failed",
    name: "AxiosError",
    response: { data: body, status },
  } as unknown as AxiosError<unknown>;
}

describe("toGoogleSheetsConfig", () => {
  it("keeps the service-account email when configured", () => {
    expect(
      toGoogleSheetsConfig({
        configured: true,
        serviceAccountEmail: " sheets@p.iam.gserviceaccount.com ",
      })
    ).toEqual({
      configured: true,
      serviceAccountEmail: "sheets@p.iam.gserviceaccount.com",
    });
  });

  it("reads as not configured without an email or on an odd body", () => {
    expect(
      toGoogleSheetsConfig({ configured: false, serviceAccountEmail: null })
    ).toEqual({ configured: false, serviceAccountEmail: null });
    expect(toGoogleSheetsConfig({ configured: true })).toEqual({
      configured: false,
      serviceAccountEmail: null,
    });
    expect(toGoogleSheetsConfig("nope").configured).toBe(false);
  });
});

describe("toGoogleSheetsOauthStatus", () => {
  it("keeps the signed-in email only when connected", () => {
    expect(
      toGoogleSheetsOauthStatus({
        available: true,
        connected: true,
        email: " me@x.com ",
      })
    ).toEqual({ available: true, connected: true, email: "me@x.com" });
    expect(
      toGoogleSheetsOauthStatus({
        available: true,
        connected: false,
        email: "stale@x.com",
      })
    ).toEqual({ available: true, connected: false, email: null });
  });

  it("reads anything unexpected as unavailable", () => {
    expect(toGoogleSheetsOauthStatus({ available: "yes" })).toEqual(
      SHEETS_OAUTH_UNAVAILABLE
    );
    expect(toGoogleSheetsOauthStatus(null)).toEqual(SHEETS_OAUTH_UNAVAILABLE);
  });
});

describe("toGoogleSheetsPickerToken", () => {
  it("accepts a numeric app id and expiry", () => {
    expect(
      toGoogleSheetsPickerToken({
        accessToken: "ya29",
        apiKey: "AIza",
        appId: 1234,
        expiresAt: 0,
      })
    ).toEqual({
      accessToken: "ya29",
      apiKey: "AIza",
      appId: "1234",
      expiresAt: "1970-01-01T00:00:00.000Z",
    });
  });

  it("throws when the picker could not open with it", () => {
    expect(() =>
      toGoogleSheetsPickerToken({ accessToken: "ya29", appId: "1" })
    ).toThrow(ConnectionsError);
  });
});

describe("googleSheetsService over the wire", () => {
  const requestSpy = vi.spyOn(apiClient, "request");
  afterEach(() => {
    requestSpy.mockReset();
  });

  it("unwraps the status envelope with the org header", async () => {
    requestSpy.mockResolvedValueOnce({
      data: {
        success: true,
        data: { available: true, connected: true, email: "me@x.com" },
      },
    } as never);
    await expect(googleSheetsService.oauthStatus("org1")).resolves.toEqual({
      available: true,
      connected: true,
      email: "me@x.com",
    });
    const [[cfg]] = requestSpy.mock.calls;
    expect(cfg.url).toBe(
      "/organization/integrations/google-sheets/oauth/status"
    );
    expect(cfg.headers).toMatchObject({ "x-org-id": "org1" });
  });

  it("reads a 404 status as unavailable, not an error", async () => {
    requestSpy.mockRejectedValueOnce(
      axiosError(404, {
        message:
          "Cannot GET /organization/integrations/google-sheets/oauth/status",
      })
    );
    await expect(googleSheetsService.oauthStatus("org1")).resolves.toEqual(
      SHEETS_OAUTH_UNAVAILABLE
    );
  });

  it("still throws other failures", async () => {
    requestSpy.mockRejectedValueOnce(axiosError(500, { message: "boom" }));
    await expect(googleSheetsService.oauthStatus("org1")).rejects.toThrow(
      "boom"
    );
  });

  it("starts sign-in with returnTo and returns Google's URL", async () => {
    requestSpy.mockResolvedValueOnce({
      data: { success: true, data: { url: "https://accounts.google.com/o" } },
    } as never);
    await expect(
      googleSheetsService.startOauth("https://app/x?source=googlesheets")
    ).resolves.toBe("https://accounts.google.com/o");
    const [[cfg]] = requestSpy.mock.calls;
    expect(cfg.method).toBe("POST");
    expect(cfg.data).toEqual({ returnTo: "https://app/x?source=googlesheets" });
  });

  it("surfaces the 409 from picker-token with its status", async () => {
    requestSpy.mockRejectedValueOnce(
      axiosError(409, { message: "No Google account is connected" })
    );
    await expect(googleSheetsService.pickerToken("org1")).rejects.toMatchObject(
      { status: 409 }
    );
  });

  it("signs out with a DELETE", async () => {
    requestSpy.mockResolvedValueOnce({ data: "" } as never);
    await googleSheetsService.disconnect("org1");
    const [[cfg]] = requestSpy.mock.calls;
    expect(cfg.method).toBe("DELETE");
    expect(cfg.url).toBe("/organization/integrations/google-sheets/oauth");
  });
});
