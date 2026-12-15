import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { commerceService } from "./commerce.service";

const api = { request: vi.spyOn(apiClient, "request") };

const ok = (data: unknown) => ({ data: { success: true, data } });

describe("commerceService", () => {
  afterEach(() => api.request.mockReset());

  it("reads the status with the org header, unwrapped", async () => {
    api.request.mockResolvedValue(
      ok({ connected: true, sync: { state: "backfilling", customers: 3 } })
    );
    const s = await commerceService.status("shopify", undefined, "org_1");
    expect(api.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "GET",
        url: "/organization/integrations/commerce/shopify/status",
        headers: expect.objectContaining({ "x-org-id": "org_1" }),
      })
    );
    expect(s.sync.state).toBe("backfilling");
    expect(s.sync.customers).toBe(3);
  });

  it("returns Shopify's authorize URL", async () => {
    api.request.mockResolvedValue(
      ok({ authorizeUrl: "https://acme.myshopify.com/admin/oauth/authorize?x" })
    );
    await expect(
      commerceService.shopifyConnect("acme.myshopify.com")
    ).resolves.toMatch(/^https:\/\/acme\.myshopify\.com/);
    expect(api.request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "/organization/integrations/shopify/connect",
        data: { shop: "acme.myshopify.com" },
      })
    );
  });

  it("refuses an authorize URL that is not https", async () => {
    api.request.mockResolvedValue(
      ok({ authorizeUrl: "http://plain.example.com" })
    );
    await expect(commerceService.wooConnect("https://x.com")).rejects.toThrow(
      /did not return/
    );
  });

  it("surfaces the backend code on a 409", async () => {
    api.request.mockRejectedValue({
      response: {
        status: 409,
        data: { error: { code: "COMMERCE_SYNC_PAUSED", message: "Paused" } },
      },
    });
    await expect(commerceService.sync("shopify")).rejects.toMatchObject({
      code: "COMMERCE_SYNC_PAUSED",
      status: 409,
    });
  });

  it("calls a missing pause route NOT_DEPLOYED", async () => {
    api.request.mockRejectedValue({
      response: {
        status: 404,
        data: {
          message:
            "Cannot POST /api/v1/organization/integrations/commerce/shopify/pause",
        },
      },
    });
    await expect(commerceService.pause("shopify")).rejects.toMatchObject({
      code: "NOT_DEPLOYED",
    });
  });

  it("sends only the four settings fields", async () => {
    api.request.mockResolvedValue(ok({ saved: true }));
    await commerceService.saveSettings("woocommerce", {
      listId: null,
      tags: ["vip"],
      ordersSince: "30d",
      importNonSubscribed: true,
    });
    expect(api.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "PUT",
        data: {
          listId: null,
          tags: ["vip"],
          ordersSince: "30d",
          importNonSubscribed: false,
        },
      })
    );
  });
});
