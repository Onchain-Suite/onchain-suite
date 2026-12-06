import { describe, expect, it, vi } from "vitest";

import { analyticsKeys, analyticsQueries } from "./analytics.queries";

const m = vi.hoisted(() => ({
  overview: vi.fn(),
  list: vi.fn(),
  get: vi.fn(),
  links: vi.fn(),
  published: vi.fn(),
}));

vi.mock("./analytics.service", () => ({
  analyticsService: { getDashboardOverview: m.overview },
}));
vi.mock("./dashboards.service", () => ({
  dashboardsApi: {
    list: m.list,
    get: m.get,
    links: m.links,
    published: m.published,
  },
}));
vi.mock("@/lib/utils", () => ({ getSelectedOrganizationId: () => "org1" }));

const run = (o: { queryFn?: unknown }) =>
  (o.queryFn as (c: unknown) => Promise<unknown>)({});

describe("analytics keys", () => {
  it("match the literals they replaced", () => {
    expect(analyticsKeys.dashboardOverview()).toEqual([
      "dashboard",
      "overview",
    ]);
    expect(analyticsKeys.published("t")).toEqual([
      "analytics",
      "published",
      "t",
    ]);
    expect(analyticsKeys.source("overview", "30d", "org1")).toEqual([
      "analytics",
      "source",
      "overview",
      "30d",
      "org1",
    ]);
    expect(analyticsKeys.dashboardList("org1")).toEqual([
      "analytics",
      "dashboards",
      "org1",
      "list",
    ]);
    expect(analyticsKeys.dashboard("org1", "d")).toEqual([
      "analytics",
      "dashboards",
      "org1",
      "one",
      "d",
    ]);
    expect(analyticsKeys.dashboardLinks("org1", "d")).toEqual([
      "analytics",
      "dashboards",
      "org1",
      "links",
      "d",
    ]);
  });

  it("queryOptions keys equal the factory keys, scoped to the org", () => {
    expect(analyticsQueries.dashboard("d").queryKey).toEqual(
      analyticsKeys.dashboard("org1", "d")
    );
    expect(analyticsQueries.dashboardOverview().queryKey).toEqual(
      analyticsKeys.dashboardOverview()
    );
  });

  it("the dashboards prefix covers every dashboard read", () => {
    const prefix = analyticsKeys.dashboards("org1");
    for (const k of [
      analyticsKeys.dashboardList("org1"),
      analyticsKeys.dashboard("org1", "d"),
      analyticsKeys.dashboardLinks("org1", "d"),
    ]) {
      expect(prefix.every((s, i) => k[i] === s)).toBe(true);
    }
    expect(analyticsKeys.dashboardList("org2")[2]).not.toBe(prefix[2]);
  });
});

describe("analytics queryFns", () => {
  it("call the right service method and propagate rejection", async () => {
    m.get.mockResolvedValueOnce({ id: "d" });
    await expect(run(analyticsQueries.dashboard("d"))).resolves.toEqual({
      id: "d",
    });
    expect(m.get).toHaveBeenCalledWith("d");
    m.links.mockResolvedValueOnce([]);
    await run(analyticsQueries.dashboardLinks("d"));
    expect(m.links).toHaveBeenCalledWith("d");
    m.published.mockRejectedValueOnce(new Error("gone"));
    await expect(run(analyticsQueries.published("t"))).rejects.toThrow("gone");
    m.overview.mockRejectedValueOnce(new Error("x"));
    await expect(run(analyticsQueries.dashboardOverview())).rejects.toThrow(
      "x"
    );
  });
});
