import type { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { metaLeadAdsService } from "./meta-lead-ads.service";

const requestSpy = vi.spyOn(apiClient, "request");
const ok = (data: unknown) => ({ data: { success: true, data } });
const lastCall = () => requestSpy.mock.calls.at(-1)?.[0];

afterEach(() => requestSpy.mockReset());

describe("metaLeadAdsService", () => {
  it("reads the status with the org header and unwraps the envelope", async () => {
    requestSpy.mockResolvedValueOnce(
      ok({ configured: true, connected: false })
    );
    await expect(
      metaLeadAdsService.status(undefined, "org_1")
    ).resolves.toMatchObject({ configured: true, connected: false });
    expect(lastCall()).toMatchObject({
      method: "GET",
      url: "/organization/integrations/meta-lead-ads/status",
      headers: expect.objectContaining({ "x-org-id": "org_1" }),
    });
  });

  it("subscribes and unsubscribes a Page at its own URL", async () => {
    requestSpy.mockResolvedValue(ok({ connected: true }));
    await metaLeadAdsService.subscribe("112233", "org_1");
    expect(lastCall()).toMatchObject({
      method: "POST",
      url: "/organization/integrations/meta-lead-ads/pages/112233/subscription",
    });
    await metaLeadAdsService.unsubscribe("112233", "org_1");
    expect(lastCall()).toMatchObject({
      method: "DELETE",
      url: "/organization/integrations/meta-lead-ads/pages/112233/subscription",
    });
  });

  it("saves a form's routing with the body as given", async () => {
    requestSpy.mockResolvedValueOnce(
      ok({ formId: "9", listId: "l1", tags: ["Meta"] })
    );
    const form = await metaLeadAdsService.saveForm(
      "9",
      { listId: "l1", tags: ["Meta"] },
      "org_1"
    );
    expect(form).toMatchObject({ formId: "9", listId: "l1", tags: ["Meta"] });
    expect(lastCall()).toMatchObject({
      method: "PUT",
      url: "/organization/integrations/meta-lead-ads/forms/9",
      data: { listId: "l1", tags: ["Meta"] },
    });
  });

  it("disconnects with DELETE on the family root", async () => {
    requestSpy.mockResolvedValueOnce(ok({ ok: true }));
    await metaLeadAdsService.disconnect("org_1");
    expect(lastCall()).toMatchObject({
      method: "DELETE",
      url: "/organization/integrations/meta-lead-ads",
    });
  });

  it("keeps the backend's code on a failure", async () => {
    requestSpy.mockRejectedValueOnce({
      isAxiosError: true,
      message: "Request failed",
      name: "AxiosError",
      response: {
        status: 409,
        data: { error: { code: "META_PAGE_IN_USE", message: "in use" } },
      },
    } as unknown as AxiosError<unknown>);
    await expect(
      metaLeadAdsService.subscribe("1", "org_1")
    ).rejects.toMatchObject({ code: "META_PAGE_IN_USE", status: 409 });
  });
});
