import { describe, expect, it, vi } from "vitest";

import { sourceQuery } from "./analytics-sources.queries";

const m = vi.hoisted(() => ({ overview: vi.fn(), holders: vi.fn() }));

vi.mock("./org-analytics.service", () => ({
  orgAnalyticsService: { overview: m.overview, holderDistribution: m.holders },
}));
vi.mock("@/audience", () => ({ audienceService: {} }));
vi.mock("@/campaigns", () => ({ campaignsService: {} }));
vi.mock("@/lib/utils", () => ({ getSelectedOrganizationId: () => "org1" }));

describe("sourceQuery", () => {
  it("keys periodic sources by period and the rest by all", () => {
    expect(sourceQuery("overview", "7d").queryKey).toEqual([
      "analytics",
      "source",
      "overview",
      "7d",
      "org1",
    ]);
    expect(sourceQuery("holders", "7d").queryKey).toEqual([
      "analytics",
      "source",
      "holders",
      "all",
      "org1",
    ]);
  });

  it("queryFn passes period and signal, and propagates rejection", async () => {
    const { signal } = new AbortController();
    m.overview.mockResolvedValueOnce({ ok: 1 });
    await expect(
      sourceQuery("overview", "30d").queryFn({ signal })
    ).resolves.toEqual({ ok: 1 });
    expect(m.overview).toHaveBeenCalledWith("30d", { signal });
    m.holders.mockRejectedValueOnce(new Error("bad"));
    await expect(
      sourceQuery("holders", "30d").queryFn({ signal })
    ).rejects.toThrow("bad");
  });
});
