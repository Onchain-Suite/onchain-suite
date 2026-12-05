import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { campaignKeys, campaignQueries } from "./campaigns.queries";

const svc = vi.hoisted(() => ({
  getCampaign: vi.fn(),
  listCampaigns: vi.fn(),
  getActivity: vi.fn(),
  getAnalytics: vi.fn(),
  getCampaignLift: vi.fn(),
  getChannelConnections: vi.fn(),
  getSendPreflight: vi.fn(),
}));
vi.mock("./campaigns.service", () => ({ campaignsService: svc }));

beforeEach(() => vi.resetAllMocks());

describe("campaignKeys match the inline literals they replaced", () => {
  it.each([
    [campaignKeys.all, ["campaigns"]],
    [campaignKeys.list(), ["campaigns", "list"]],
    [campaignKeys.detail("c1"), ["campaigns", "detail", "c1"]],
    [campaignKeys.activity("c1"), ["campaigns", "detail", "c1", "activity"]],
    [campaignKeys.analytics("c1"), ["campaigns", "analytics", "c1"]],
    [campaignKeys.lift("c1"), ["campaigns", "lift", "c1"]],
    [campaignKeys.goal("c1"), ["campaigns", "goal", "c1"]],
    [campaignKeys.preview("c1", "t1"), ["campaigns", "preview", "c1", "t1"]],
    [campaignKeys.channelConnections(), ["campaigns", "channel-connections"]],
    [
      campaignKeys.memberAccess("o1", "u1"),
      ["campaigns", "member-access", "o1", "u1"],
    ],
    [campaignKeys.sendPreflight("c1"), ["campaigns", "c1", "send-preflight"]],
    [campaignKeys.channelReport("c1"), ["campaigns", "c1", "channel-report"]],
    [campaignKeys.realAccounts("c1"), ["campaigns", "c1", "real-accounts"]],
    [
      campaignKeys.dmPreflight("c1", "x"),
      ["campaigns", "c1", "dm-preflight", "x"],
    ],
    [campaignKeys.editorContent("c1"), ["campaigns", "editor-content", "c1"]],
    [campaignKeys.byId("c1"), ["campaigns", "c1"]],
  ])("%j", (actual, expected) => {
    expect([...actual]).toEqual(expected);
  });

  it("keeps undefined/null segments so a missing id never collides with a real one", () => {
    expect([...campaignKeys.goal(undefined)]).toEqual([
      "campaigns",
      "goal",
      undefined,
    ]);
    expect([...campaignKeys.dmPreflight(null, undefined)]).toEqual([
      "campaigns",
      null,
      "dm-preflight",
      undefined,
    ]);
    expect(campaignKeys.goal(undefined)).not.toEqual(campaignKeys.goal("c1"));
  });

  it("every key is under campaignKeys.all, so one invalidation reaches all", () => {
    const keys = [
      campaignKeys.list(),
      campaignKeys.detail("c1"),
      campaignKeys.sendPreflight("c1"),
      campaignKeys.dmPreflight("c1", "x"),
      campaignKeys.byId("c1"),
    ];
    for (const k of keys) expect(k[0]).toBe(campaignKeys.all[0]);
  });

  it("detail and activity share the detail prefix; byId prefixes id-first keys", () => {
    expect(campaignKeys.activity("c1").slice(0, 3)).toEqual([
      ...campaignKeys.detail("c1"),
    ]);
    expect(campaignKeys.sendPreflight("c1").slice(0, 2)).toEqual([
      ...campaignKeys.byId("c1"),
    ]);
  });
});

describe("campaignQueries", () => {
  const client = () =>
    new QueryClient({ defaultOptions: { queries: { retry: false } } });

  it("uses the factory key and calls the service with the id", async () => {
    svc.getCampaign.mockResolvedValue({ id: "c1" });
    const qc = client();
    await qc.fetchQuery(campaignQueries.detail("c1"));
    expect(svc.getCampaign).toHaveBeenCalledWith("c1");
    expect(qc.getQueryData(campaignKeys.detail("c1"))).toEqual({ id: "c1" });
  });

  it("list asks for page 1 with limit 200", async () => {
    svc.listCampaigns.mockResolvedValue([]);
    await client().fetchQuery(campaignQueries.list());
    expect(svc.listCampaigns).toHaveBeenCalledWith({ page: 1, limit: 200 });
  });

  it("a disabled query (missing id) never fires the service", async () => {
    const qc = client();
    const observerOptions = {
      ...campaignQueries.analytics(""),
      enabled: false,
    };
    const { QueryObserver } = await import("@tanstack/react-query");
    const unsub = new QueryObserver(qc, observerOptions).subscribe(() => {});
    await Promise.resolve();
    unsub();
    expect(svc.getAnalytics).not.toHaveBeenCalled();
    expect(qc.getQueryState(campaignKeys.analytics(""))?.fetchStatus).toBe(
      "idle"
    );
  });

  it.each([
    ["detail", () => campaignQueries.detail("c1"), svc.getCampaign],
    ["analytics", () => campaignQueries.analytics("c1"), svc.getAnalytics],
    ["activity", () => campaignQueries.activity("c1"), svc.getActivity],
    ["lift", () => campaignQueries.lift("c1"), svc.getCampaignLift],
    [
      "sendPreflight",
      () => campaignQueries.sendPreflight("c1"),
      svc.getSendPreflight,
    ],
    ["list", () => campaignQueries.list(), svc.listCampaigns],
    [
      "channelConnections",
      () => campaignQueries.channelConnections(),
      svc.getChannelConnections,
    ],
  ])(
    "%s rejects when the service fails and caches no data",
    async (_n, make, fn) => {
      fn.mockRejectedValue(new Error("boom"));
      const qc = client();
      const opts = make();
      await expect(
        qc.fetchQuery({
          queryKey: opts.queryKey,
          queryFn: opts.queryFn as () => Promise<unknown>,
        })
      ).rejects.toThrow("boom");
      expect(qc.getQueryData(opts.queryKey)).toBeUndefined();
      expect(qc.getQueryState(opts.queryKey)?.status).toBe("error");
    }
  );
});
