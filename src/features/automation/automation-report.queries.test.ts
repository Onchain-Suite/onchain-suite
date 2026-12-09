import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  automationReportKeys,
  automationReportQueries,
} from "./automation-report.queries";

const svc = vi.hoisted(() => ({
  buildAutomationReport: vi.fn(),
  fetchAutomationTimeSeries: vi.fn(),
  fetchEmailDomainSummary: vi.fn(),
}));
vi.mock("./automation-report.service", () => svc);

type Ctx = { signal: AbortSignal };
const run = (opts: { queryFn?: unknown }): Promise<unknown> =>
  (opts.queryFn as (ctx: Ctx) => Promise<unknown>)({
    signal: new AbortController().signal,
  });

beforeEach(() => vi.resetAllMocks());

const R30 = { period: "30days" } as const;

describe("report keys match the old inline literals", () => {
  it("builds the exact arrays", () => {
    expect(automationReportKeys.all).toEqual(["reports", "automation"]);
    expect(automationReportKeys.summary("o1")).toEqual([
      "reports",
      "automation",
      "summary",
      "o1",
    ]);
    expect(automationReportKeys.emailDomains("o1")).toEqual([
      "reports",
      "automation",
      "email-domains",
      "o1",
    ]);
    expect(automationReportKeys.timeSeries(null, { period: "7days" })).toEqual([
      "reports",
      "automation",
      "time-series",
      null,
      { period: "7days" },
    ]);
  });

  it("queryOptions carry the factory key", () => {
    expect(automationReportQueries.summary("o1").queryKey).toEqual(
      automationReportKeys.summary("o1")
    );
    expect(automationReportQueries.emailDomains("o1").queryKey).toEqual(
      automationReportKeys.emailDomains("o1")
    );
    expect(automationReportQueries.timeSeries("o1", R30).queryKey).toEqual(
      automationReportKeys.timeSeries("o1", R30)
    );
  });

  it("the Refresh prefix is a prefix of every report key", () => {
    for (const key of [
      automationReportKeys.summary("o1"),
      automationReportKeys.emailDomains("o1"),
      automationReportKeys.timeSeries("o1", R30),
    ]) {
      expect(key.slice(0, automationReportKeys.all.length)).toEqual(
        automationReportKeys.all
      );
    }
  });

  it("keeps the org out of other orgs' cache entries", () => {
    expect(automationReportKeys.summary("a")).not.toEqual(
      automationReportKeys.summary("b")
    );
  });
});

describe("report queryFns", () => {
  it("summary forwards the signal and progress callback", async () => {
    svc.buildAutomationReport.mockResolvedValue({ rows: [] });
    const onProgress = vi.fn();
    const opts = automationReportQueries.summary("o1", onProgress);
    await expect(run(opts)).resolves.toEqual({ rows: [] });
    expect(svc.buildAutomationReport).toHaveBeenCalledWith({
      signal: expect.any(AbortSignal),
      onProgress,
    });
  });

  it("summary propagates a rejection", async () => {
    svc.buildAutomationReport.mockRejectedValue(new Error("boom"));
    await expect(run(automationReportQueries.summary("o1"))).rejects.toThrow(
      "boom"
    );
  });

  it("emailDomains calls the domain summary with the signal", async () => {
    svc.fetchEmailDomainSummary.mockResolvedValue([]);
    await run(automationReportQueries.emailDomains("o1"));
    expect(svc.fetchEmailDomainSummary).toHaveBeenCalledWith({
      signal: expect.any(AbortSignal),
    });
  });

  it("timeSeries asks for the picked range and propagates a rejection", async () => {
    svc.fetchAutomationTimeSeries.mockRejectedValue(new Error("nope"));
    const custom = { from: "2026-11-01", to: "2026-11-30" };
    await expect(
      run(automationReportQueries.timeSeries("o1", custom))
    ).rejects.toThrow("nope");
    expect(svc.fetchAutomationTimeSeries).toHaveBeenCalledWith(custom, {
      signal: expect.any(AbortSignal),
    });
  });

  it("a different range is a different cache entry", () => {
    expect(automationReportKeys.timeSeries("o1", R30)).not.toEqual(
      automationReportKeys.timeSeries("o1", {
        from: "2026-11-01",
        to: "2026-11-30",
      })
    );
  });

  it("keeps the report defaults (no retry, 60s stale)", () => {
    const o = automationReportQueries.summary("o1");
    expect(o.retry).toBe(false);
    expect(o.staleTime).toBe(60_000);
  });
});
