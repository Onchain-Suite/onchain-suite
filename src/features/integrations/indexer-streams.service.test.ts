import type { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api-client";

import { indexerStreamsService } from "./indexer-streams.service";

const requestSpy = vi.spyOn(apiClient, "request");

function axiosError(status: number, body: unknown): AxiosError<unknown> {
  return {
    isAxiosError: true,
    message: "Request failed",
    name: "AxiosError",
    response: { data: body, status },
  } as unknown as AxiosError<unknown>;
}

const wire = {
  provider: "alchemy",
  url: "https://api.example/integrations/indexer/hooks/tok_1",
  hasSigningSecret: false,
  signatureSupported: true,
  createdAt: "2026-12-11T10:00:00Z",
  lastDeliveryAt: null,
  deliveryCount: 0,
};

const ok = (data: unknown) =>
  requestSpy.mockResolvedValueOnce({ data: { success: true, data } });

const lastConfig = () => requestSpy.mock.calls.at(-1)?.[0];

afterEach(() => requestSpy.mockReset());

describe("indexerStreamsService", () => {
  it("lists the workspace's URLs with the org header and a timeout", async () => {
    ok([wire]);
    const list = await indexerStreamsService.list(undefined, "org_1");
    expect(list).toEqual([wire]);
    expect(lastConfig()).toMatchObject({
      method: "GET",
      url: "/organization/integrations/indexer/endpoints",
      timeout: 15_000,
      headers: expect.objectContaining({ "x-org-id": "org_1" }),
    });
  });

  it("reads a server without the route (404) as null", async () => {
    requestSpy.mockRejectedValueOnce(
      axiosError(404, { message: "Cannot GET /x" })
    );
    expect(await indexerStreamsService.list(undefined, "org_1")).toBeNull();
  });

  it("throws other failures", async () => {
    requestSpy.mockRejectedValueOnce(axiosError(500, { message: "boom" }));
    await expect(
      indexerStreamsService.list(undefined, "org_1")
    ).rejects.toThrow("boom");
  });

  it("creates a URL for a provider", async () => {
    ok(wire);
    await expect(
      indexerStreamsService.create("alchemy", "org_1")
    ).resolves.toEqual(wire);
    expect(lastConfig()).toMatchObject({
      method: "POST",
      url: "/organization/integrations/indexer/endpoints",
      data: { provider: "alchemy" },
    });
  });

  it("saves and clears the signing secret", async () => {
    ok({ ...wire, hasSigningSecret: true });
    const saved = await indexerStreamsService.setSigningSecret(
      "alchemy",
      "whsec_1",
      "org_1"
    );
    expect(saved.hasSigningSecret).toBe(true);
    expect(lastConfig()).toMatchObject({
      method: "PUT",
      url: "/organization/integrations/indexer/endpoints/alchemy/signing-secret",
      data: { secret: "whsec_1" },
    });

    ok(wire);
    await indexerStreamsService.setSigningSecret("alchemy", null, "org_1");
    expect(lastConfig()).toMatchObject({ data: { secret: null } });
  });

  it("rotates and removes", async () => {
    ok({ ...wire, url: "https://new" });
    const rotated = await indexerStreamsService.rotate("moralis", "org_1");
    expect(rotated.url).toBe("https://new");
    expect(lastConfig()).toMatchObject({
      method: "POST",
      url: "/organization/integrations/indexer/endpoints/moralis/rotate",
    });

    ok({ deleted: true });
    await indexerStreamsService.remove("moralis", "org_1");
    expect(lastConfig()).toMatchObject({
      method: "DELETE",
      url: "/organization/integrations/indexer/endpoints/moralis",
    });
  });

  it("rejects an answer with no URL", async () => {
    ok({ provider: "alchemy" });
    await expect(
      indexerStreamsService.create("alchemy", "org_1")
    ).rejects.toThrow("did not return the webhook URL");
  });
});
