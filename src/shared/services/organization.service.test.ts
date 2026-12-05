import { afterEach, describe, expect, it, vi } from "vitest";

import {
  fetchBranding,
  fetchOrganization,
  organizationQueries,
} from "./organization.service";

interface RespondParams {
  ok: boolean;
  status?: number;
  body?: unknown;
}

const respond = (init: RespondParams) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: init.ok,
      status: init.status ?? 200,
      json: async () => {
        if (init.body === undefined) throw new Error("no body");
        return init.body;
      },
    })
  );

afterEach(() => vi.unstubAllGlobals());

describe("fetchBranding", () => {
  it("returns the envelope as sent", async () => {
    respond({ ok: true, body: { success: true, data: { logoUrl: "/l.png" } } });
    await expect(fetchBranding()).resolves.toEqual({
      success: true,
      data: { logoUrl: "/l.png" },
    });
  });

  it("resolves to a failed envelope instead of throwing", async () => {
    respond({ ok: false, status: 404 });
    await expect(fetchBranding()).resolves.toEqual({
      success: false,
      status: 404,
    });
    respond({ ok: true });
    await expect(fetchBranding()).resolves.toEqual({ success: false });
  });
});

describe("fetchOrganization", () => {
  it("unwraps the data envelope", async () => {
    respond({ ok: true, body: { success: true, data: { status: "active" } } });
    await expect(fetchOrganization()).resolves.toEqual({ status: "active" });
  });

  it("throws on a failed response", async () => {
    respond({ ok: false, status: 500 });
    await expect(fetchOrganization()).rejects.toThrow();
  });
});

describe("organizationQueries", () => {
  it("nests every key under organization so one invalidation clears all", () => {
    expect(organizationQueries.branding().queryKey).toEqual([
      "organization",
      "branding",
    ]);
    expect(organizationQueries.summary().queryKey).toEqual([
      "organization",
      "summary",
    ]);
  });
});
