import { beforeEach, describe, expect, it, vi } from "vitest";

import { automationBuilderKeys } from "./automation-builder.queries";
import {
  automationListKeys,
  automationListQueries,
} from "./automation-list.queries";

const svc = vi.hoisted(() => ({
  getMetrics: vi.fn(),
  listAutomations: vi.fn(),
  searchAutomations: vi.fn(),
}));
vi.mock("@/automation/automation.service", () => ({ automationService: svc }));
vi.mock("@/automation/automation-sunset.service", () => ({
  automationSunsetService: { get: vi.fn() },
}));

const run = <T>(opts: { queryFn?: unknown }): Promise<T> =>
  (opts.queryFn as (ctx: unknown) => Promise<T>)({});

beforeEach(() => vi.resetAllMocks());

describe("key shapes match the old inline literals", () => {
  it("keeps every key under the invalidated ['automations'] prefix", () => {
    expect(automationListKeys.metrics()).toEqual(["automations", "metrics"]);
    expect(
      automationListKeys.list({ filter: "all", search: "", page: 1 })
    ).toEqual(["automations", "list", { filter: "all", search: "", page: 1 }]);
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
    expect(automationListKeys.statusTotals()).not.toEqual([
      "automations",
      "counts",
    ]);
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

describe("list", () => {
  const params = { filter: "all" as const, search: "", page: 2 };

  it("maps the draft chip to the drafts tab, not a status", async () => {
    svc.listAutomations.mockResolvedValue({ data: [] });
    await run(automationListQueries.list({ ...params, filter: "draft" }, 20));
    expect(svc.listAutomations).toHaveBeenCalledWith({
      page: 2,
      limit: 20,
      tab: "drafts",
    });
  });

  it("sends no status for the all chip", async () => {
    svc.listAutomations.mockResolvedValue({ data: [] });
    await run(automationListQueries.list(params, 20));
    expect(svc.listAutomations).toHaveBeenCalledWith({ page: 2, limit: 20 });
  });

  it("searches across statuses, ignoring the chip", async () => {
    svc.searchAutomations.mockResolvedValue({ data: [] });
    await run(
      automationListQueries.list(
        { filter: "paused", search: "drip", page: 1 },
        20
      )
    );
    expect(svc.searchAutomations).toHaveBeenCalledWith({
      q: "drip",
      page: 1,
      limit: 20,
    });
    expect(svc.listAutomations).not.toHaveBeenCalled();
  });

  it("propagates service errors so the page can show its error state", async () => {
    svc.listAutomations.mockRejectedValue(new Error("502"));
    await expect(run(automationListQueries.list(params, 20))).rejects.toThrow(
      "502"
    );
  });
});
