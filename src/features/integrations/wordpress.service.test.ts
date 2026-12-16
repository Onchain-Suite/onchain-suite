import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { wordpressService } from "./wordpress.service";

const requestSpy = vi.spyOn(apiClient, "request");
const ok = (data: unknown) => ({ data: { success: true, data } });
const lastCall = () => requestSpy.mock.calls.at(-1)?.[0];

const ENDPOINT = {
  url: "https://api.example.com/api/v1/integrations/wordpress/submissions/wpk_1",
  key: "k_1",
  createdAt: "2026-12-15T09:00:00.000Z",
  deliveries: 0,
  lastDeliveryAt: null,
  lastTestAt: null,
  lastTest: null,
  lastError: null,
  lastErrorAt: null,
};

afterEach(() => requestSpy.mockReset());

describe("wordpressService", () => {
  it("reads no endpoint as null", async () => {
    requestSpy.mockResolvedValueOnce(ok(null));
    await expect(wordpressService.endpoint(undefined, "o")).resolves.toBeNull();
    expect(lastCall()).toMatchObject({
      method: "GET",
      url: "/organization/integrations/wordpress/endpoint",
    });
  });

  it("creates and rotates the endpoint", async () => {
    requestSpy.mockResolvedValueOnce(ok(ENDPOINT));
    await expect(wordpressService.create("o")).resolves.toEqual(ENDPOINT);
    expect(lastCall()).toMatchObject({
      method: "POST",
      url: "/organization/integrations/wordpress/endpoint",
    });
    requestSpy.mockResolvedValueOnce(ok(ENDPOINT));
    await wordpressService.rotate("o");
    expect(lastCall()).toMatchObject({
      method: "POST",
      url: "/organization/integrations/wordpress/endpoint/rotate",
    });
  });

  it("refuses an endpoint answer with no URL", async () => {
    requestSpy.mockResolvedValueOnce(ok({}));
    await expect(wordpressService.create("o")).rejects.toMatchObject({
      code: "BAD_RESPONSE",
    });
  });

  it("deletes the endpoint", async () => {
    requestSpy.mockResolvedValueOnce(ok({ ok: true }));
    await wordpressService.remove("o");
    expect(lastCall()).toMatchObject({
      method: "DELETE",
      url: "/organization/integrations/wordpress/endpoint",
    });
  });

  it("saves the default and a form, encoding the form key", async () => {
    requestSpy.mockResolvedValueOnce(
      ok({ listId: null, tags: [], consentMode: null })
    );
    await wordpressService.saveDefault({ listId: null, tags: [] }, "o");
    expect(lastCall()).toMatchObject({
      method: "PUT",
      url: "/organization/integrations/wordpress/routing",
    });

    requestSpy.mockResolvedValueOnce(
      ok({ formKey: "shop:3", listId: null, tags: [], consentMode: null })
    );
    await expect(
      wordpressService.saveForm(
        "shop:3",
        { listId: null, tags: [], consentMode: null },
        "o"
      )
    ).resolves.toMatchObject({ formKey: "shop:3" });
    expect(lastCall()).toMatchObject({
      method: "PUT",
      url: "/organization/integrations/wordpress/forms/shop%3A3",
    });
  });
});
