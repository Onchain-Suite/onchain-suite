import type { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { oauthService } from "./oauth.service";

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

describe("oauthService.status", () => {
  it("reads the providers with the org header and unwraps the envelope", async () => {
    requestSpy.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          providers: [
            {
              connector: "hubspot",
              available: true,
              redirectUri: "https://cb",
            },
          ],
        },
      },
    });

    await expect(oauthService.status(undefined, "org_1")).resolves.toEqual({
      providers: [
        { connector: "hubspot", available: true, redirectUri: "https://cb" },
      ],
    });
    const config = requestSpy.mock.calls[0]?.[0];
    expect(config?.url).toBe("/organization/integrations/oauth/status");
    expect(config?.headers).toMatchObject({ "x-org-id": "org_1" });
  });

  it("answers null on a server without the route", async () => {
    requestSpy.mockRejectedValueOnce(
      axiosError(404, {
        message: "Cannot GET /organization/integrations/oauth/status",
      })
    );
    await expect(oauthService.status(undefined, "org_1")).resolves.toBeNull();
  });

  it("lets any other failure through", async () => {
    requestSpy.mockRejectedValueOnce(axiosError(500, { message: "boom" }));
    await expect(oauthService.status(undefined, "org_1")).rejects.toThrow(
      "boom"
    );
  });
});

describe("oauthService.authorizeUrl", () => {
  it("navigates through the proxy with the org as a query param", () => {
    expect(oauthService.authorizeUrl("hubspot", "org 1")).toBe(
      "/api/v1/organization/integrations/oauth/hubspot/authorize?orgId=org%201"
    );
  });

  it("adds sandbox=1 for a Salesforce sandbox only", () => {
    expect(
      oauthService.authorizeUrl("salesforce", "org_1", { sandbox: true })
    ).toBe(
      "/api/v1/organization/integrations/oauth/salesforce/authorize?orgId=org_1&sandbox=1"
    );
    expect(
      oauthService.authorizeUrl("hubspot", "org_1", { sandbox: true })
    ).not.toContain("sandbox");
  });

  it("adds an app path to come back to, and only an app path", () => {
    expect(
      oauthService.authorizeUrl("canva", "org_1", {
        returnTo: "/campaigns/editor?campaign=c1",
      })
    ).toBe(
      "/api/v1/organization/integrations/oauth/canva/authorize?orgId=org_1&returnTo=%2Fcampaigns%2Feditor%3Fcampaign%3Dc1"
    );
    expect(
      oauthService.authorizeUrl("slack", "org_1", {
        returnTo: "https://evil.example",
      })
    ).not.toContain("returnTo");
  });
});
