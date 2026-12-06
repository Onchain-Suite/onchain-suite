import { describe, expect, it, vi } from "vitest";

import {
  fetchOrganizationDetail,
  organizationDetailQueries,
} from "./organization-detail.queries";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/api-client", () => ({ apiClient: { get } }));

describe("organization detail", () => {
  it("keeps the old per-org key and matches the options key", () => {
    expect(organizationDetailQueries.detail("o1").queryKey).toEqual([
      "organization",
      "detail",
      "o1",
    ]);
  });

  it("sends x-org-id, unwraps { data } and falls back to an empty record", async () => {
    get.mockResolvedValueOnce({ data: { data: { timezone: "UTC" } } });
    await expect(fetchOrganizationDetail("o1")).resolves.toEqual({
      timezone: "UTC",
    });
    expect(get).toHaveBeenLastCalledWith("/organization", {
      headers: { "x-org-id": "o1" },
    });
    get.mockResolvedValueOnce({ data: { timezone: "Africa/Lagos" } });
    await expect(fetchOrganizationDetail("o1")).resolves.toEqual({
      timezone: "Africa/Lagos",
    });
    get.mockResolvedValueOnce({ data: "nope" });
    await expect(fetchOrganizationDetail("o1")).resolves.toEqual({});
  });

  it("propagates a request failure", async () => {
    get.mockRejectedValueOnce(new Error("down"));
    await expect(fetchOrganizationDetail("o1")).rejects.toThrow("down");
  });
});
