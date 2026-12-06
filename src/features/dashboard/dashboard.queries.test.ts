import { beforeEach, describe, expect, it, vi } from "vitest";

import { dashboardKeys, dashboardQueries } from "./dashboard.queries";

const svc = vi.hoisted(() => ({
  allLinks: vi.fn(),
  listThreads: vi.fn(),
}));
vi.mock("@/analytics", () => ({
  analyticsKeys: {
    dashboards: (orgId: string) => ["analytics", "dashboards", orgId] as const,
  },
  dashboardsApi: { allLinks: svc.allLinks },
}));
vi.mock("@/inbox", () => ({ inboxService: { listThreads: svc.listThreads } }));

const run = (opts: { queryFn?: unknown }): Promise<unknown> =>
  (opts.queryFn as () => Promise<unknown>)();

beforeEach(() => vi.resetAllMocks());

describe("dashboard keys", () => {
  it("match the old inline literals", () => {
    expect(dashboardKeys.latestUnread()).toEqual(["home", "latest-unread"]);
    expect(dashboardKeys.allLinks("o1")).toEqual([
      "analytics",
      "dashboards",
      "o1",
      "all-links",
    ]);
  });

  it("a missing org collapses to the empty-string segment", () => {
    expect(dashboardKeys.allLinks(null)).toEqual([
      "analytics",
      "dashboards",
      "",
      "all-links",
    ]);
    expect(dashboardKeys.allLinks(undefined)).toEqual(
      dashboardKeys.allLinks(null)
    );
  });

  it("the analytics dashboards prefix refreshes all-links", () => {
    const prefix = ["analytics", "dashboards", "o1"];
    expect(dashboardKeys.allLinks("o1").slice(0, 3)).toEqual(prefix);
  });

  it("queryOptions carry the factory key", () => {
    expect(dashboardQueries.latestUnread().queryKey).toEqual(
      dashboardKeys.latestUnread()
    );
    expect(dashboardQueries.hasPublishedLink("o1").queryKey).toEqual(
      dashboardKeys.allLinks("o1")
    );
  });
});

describe("dashboard queryFns", () => {
  it("latestUnread asks for one unread INBOX thread; propagates rejection", async () => {
    svc.listThreads.mockResolvedValueOnce({ items: [] });
    await run(dashboardQueries.latestUnread());
    expect(svc.listThreads).toHaveBeenCalledWith({
      folder: "INBOX",
      unread: true,
      limit: 1,
    });
    svc.listThreads.mockRejectedValueOnce(new Error("x"));
    await expect(run(dashboardQueries.latestUnread())).rejects.toThrow("x");
  });

  it("hasPublishedLink is true only when a link exists", async () => {
    svc.allLinks.mockResolvedValueOnce([{ id: 1 }]);
    await expect(run(dashboardQueries.hasPublishedLink("o"))).resolves.toBe(
      true
    );
    svc.allLinks.mockResolvedValueOnce([]);
    await expect(run(dashboardQueries.hasPublishedLink("o"))).resolves.toBe(
      false
    );
    svc.allLinks.mockRejectedValueOnce(new Error("y"));
    await expect(run(dashboardQueries.hasPublishedLink("o"))).rejects.toThrow(
      "y"
    );
  });
});
