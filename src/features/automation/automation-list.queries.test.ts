import { beforeEach, describe, expect, it, vi } from "vitest";

import { automationBuilderKeys } from "./automation-builder.queries";
import {
  automationListKeys,
  automationListQueries,
} from "./automation-list.queries";

const svc = vi.hoisted(() => ({
  getCounts: vi.fn(),
  getMetrics: vi.fn(),
  listAutomations: vi.fn(),
  searchAutomations: vi.fn(),
  listTemplates: vi.fn(),
}));
vi.mock("@/automation/automation.service", () => ({ automationService: svc }));
vi.mock("@/automation/automation-sunset.service", () => ({
  automationSunsetService: { get: vi.fn() },
}));

interface ListPage {
  items: unknown[];
  total: number;
}

interface TemplateRow {
  id: string;
}

const run = <T>(opts: { queryFn?: unknown }): Promise<T> =>
  (opts.queryFn as (ctx: unknown) => Promise<T>)({});

beforeEach(() => vi.resetAllMocks());

describe("key shapes match the old inline literals", () => {
  it("keeps every key under the invalidated ['automations'] prefix", () => {
    expect(automationListKeys.counts()).toEqual(["automations", "counts"]);
    expect(automationListKeys.metrics()).toEqual(["automations", "metrics"]);
    expect(
      automationListKeys.list({ filter: "all", search: "", page: 1 })
    ).toEqual(["automations", "list", { filter: "all", search: "", page: 1 }]);
    expect(
      automationListKeys.tabList({
        activeTab: "active",
        page: 1,
        limit: 20,
        q: "",
      })
    ).toEqual([
      "automations",
      "list",
      { activeTab: "active", page: 1, limit: 20, q: "" },
    ]);
    expect(automationListKeys.templates("x")).toEqual([
      "automations",
      "templates",
      { q: "x" },
    ]);
    expect(automationListKeys.sunset("a1")).toEqual([
      "automations",
      "a1",
      "settings",
      "sunset",
    ]);
    expect(automationListKeys.home("paused")).toEqual([
      "automations",
      "home",
      "paused",
    ]);
    expect(automationListKeys.home("active")).toEqual([
      "automations",
      "home",
      "active",
    ]);
    expect(automationBuilderKeys.contractEvents("base", "0xabc", "")).toEqual([
      "automations",
      "builder",
      "contract-events",
      "base",
      "0xabc",
      "",
    ]);
    expect(automationBuilderKeys.contractEventsAll()).toEqual([
      "automations",
      "builder",
      "contract-events",
    ]);
  });

  it("the chip totals read has its own key, not the counts endpoint's", () => {
    expect(automationListKeys.statusTotals()).not.toEqual(
      automationListKeys.counts()
    );
    expect(automationListKeys.statusTotals().slice(0, 2)).toEqual([
      "automations",
      "counts",
    ]);
  });

  it("queryOptions carry the same key as the factory", () => {
    expect(automationListQueries.metrics().queryKey).toEqual(
      automationListKeys.metrics()
    );
    expect(automationListQueries.home("active", 5).queryKey).toEqual(
      automationListKeys.home("active")
    );
  });
});

describe("statusTotals", () => {
  it("reports a failed read as unknown, never 0", async () => {
    svc.listAutomations
      .mockResolvedValueOnce({ meta: { total: 7 } })
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce({ meta: { total: 0 } })
      .mockRejectedValueOnce(new Error("boom"));
    const r = await run<Record<string, number | undefined>>(
      automationListQueries.statusTotals()
    );
    expect(r.active).toBeUndefined();
    expect(r.draft).toBeUndefined();
  });
});

describe("tabList", () => {
  const key = (activeTab: string, q = "") => ({
    activeTab,
    page: 1,
    limit: 20,
    q,
  });

  it("makes no request for the templates tab", async () => {
    const r = await run(automationListQueries.tabList(key("templates")));
    expect(r).toEqual({ items: [], total: 0 });
    expect(svc.listAutomations).not.toHaveBeenCalled();
  });

  it("merges active and paused and tolerates empty or odd payloads", async () => {
    svc.listAutomations
      .mockResolvedValueOnce({ items: [{ id: "a" }] })
      .mockResolvedValueOnce("garbage");
    const r = await run<ListPage>(automationListQueries.tabList(key("active")));
    expect(r).toEqual({ items: [{ id: "a" }], total: 1 });
  });

  it("empty lists give a zero total", async () => {
    svc.listAutomations.mockResolvedValue([]);
    const r = await run(automationListQueries.tabList(key("drafts")));
    expect(r).toEqual({ items: [], total: 0 });
  });

  it("search filters drafts out of the active tab", async () => {
    svc.searchAutomations.mockResolvedValue({
      items: [
        { id: "d", status: "draft" },
        { id: "a", status: "active" },
      ],
    });
    const r = await run<{ items: unknown[] }>(
      automationListQueries.tabList(key("active", "q"))
    );
    expect(r.items).toEqual([{ id: "a", status: "active" }]);
  });

  it("propagates service errors so the query can show its error state", async () => {
    svc.listAutomations.mockRejectedValue(new Error("500"));
    await expect(
      run(automationListQueries.tabList(key("active")))
    ).rejects.toThrow("500");
  });
});

describe("templates", () => {
  it("drops id-less rows and filters by name", async () => {
    svc.listTemplates.mockResolvedValue({
      items: [
        { id: "1", name: "Welcome" },
        { name: "no id" },
        { id: "2", name: "Churn" },
      ],
    });
    const r = await run<TemplateRow[]>(automationListQueries.templates("wel"));
    expect(r.map((t) => t.id)).toEqual(["1"]);
  });
});
