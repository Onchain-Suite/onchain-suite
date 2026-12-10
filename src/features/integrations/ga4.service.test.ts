import type { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import {
  GA4_ACCOUNT_UNAVAILABLE,
  ga4Service,
  toGa4ServiceAccount,
} from "./ga4.service";

const requestSpy = vi.spyOn(apiClient, "request");

function axiosError(status: number, body: unknown): AxiosError<unknown> {
  return {
    isAxiosError: true,
    message: "Request failed",
    name: "AxiosError",
    response: { data: body, status },
  } as unknown as AxiosError<unknown>;
}

afterEach(() => {
  requestSpy.mockReset();
});

describe("toGa4ServiceAccount", () => {
  it("is available only with an email to add", () => {
    expect(
      toGa4ServiceAccount({
        available: true,
        email: " ws@p.iam.gserviceaccount.com ",
        reason: null,
      })
    ).toEqual({
      available: true,
      email: "ws@p.iam.gserviceaccount.com",
      reason: null,
    });
    expect(toGa4ServiceAccount({ available: true, email: "" })).toEqual(
      GA4_ACCOUNT_UNAVAILABLE
    );
  });

  it("keeps the server's reason when unavailable", () => {
    expect(
      toGa4ServiceAccount({ available: false, email: null, reason: "Quota" })
    ).toEqual({ available: false, email: null, reason: "Quota" });
    expect(toGa4ServiceAccount("nope")).toEqual(GA4_ACCOUNT_UNAVAILABLE);
  });
});

describe("ga4Service.serviceAccount", () => {
  it("unwraps the envelope with the org header", async () => {
    requestSpy.mockResolvedValueOnce({
      data: {
        success: true,
        data: { available: true, email: "ws@x.com", reason: null },
      },
    } as never);
    await expect(ga4Service.serviceAccount("org1")).resolves.toEqual({
      available: true,
      email: "ws@x.com",
      reason: null,
    });
    const [[cfg]] = requestSpy.mock.calls;
    expect(cfg.method).toBe("GET");
    expect(cfg.url).toBe("/organization/integrations/ga4/service-account");
    expect(cfg.headers).toMatchObject({ "x-org-id": "org1" });
  });

  it("reads a 404 as unavailable so the key-file form stays", async () => {
    requestSpy.mockRejectedValueOnce(
      axiosError(404, {
        message: "Cannot GET /organization/integrations/ga4/service-account",
      })
    );
    await expect(ga4Service.serviceAccount("org1")).resolves.toEqual(
      GA4_ACCOUNT_UNAVAILABLE
    );
  });

  it("throws other failures", async () => {
    requestSpy.mockRejectedValueOnce(axiosError(403, { message: "Forbidden" }));
    await expect(ga4Service.serviceAccount("org1")).rejects.toThrow(
      "Forbidden"
    );
  });
});
