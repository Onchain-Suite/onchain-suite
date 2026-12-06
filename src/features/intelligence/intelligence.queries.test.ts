import { describe, expect, it, vi } from "vitest";

import { intelligenceKeys, intelligenceQueries } from "./intelligence.queries";

const m = vi.hoisted(() => ({
  getSegmentsMetrics: vi.fn(),
  getSegment: vi.fn(),
  getSegmentProfiles: vi.fn(),
  getReport: vi.fn(),
  getQueryHistory: vi.fn(),
  getQueryStarters: vi.fn(),
  getQueryStatus: vi.fn(),
  getQueryResults: vi.fn(),
  getQuerySummary: vi.fn(),
  getQueryReportData: vi.fn(),
  getEnrichmentStatus: vi.fn(),
  getNftEnrichment: vi.fn(),
  explainSegment: vi.fn(),
  previewRules: vi.fn(),
  listSegmentsPage: vi.fn(),
  listSegments: vi.fn(),
}));

vi.mock("./intelligence-segments.service", () => ({
  intelligenceSegmentsService: { listSegments: m.listSegments },
}));
vi.mock("./intelligence.service", () => ({
  intelligenceService: {
    getSegmentsMetrics: m.getSegmentsMetrics,
    getSegment: m.getSegment,
    getSegmentProfiles: m.getSegmentProfiles,
    getReport: m.getReport,
    getQueryHistory: m.getQueryHistory,
    getQueryStarters: m.getQueryStarters,
    getQueryStatus: m.getQueryStatus,
    getQueryResults: m.getQueryResults,
    getQuerySummary: m.getQuerySummary,
    getQueryReportData: m.getQueryReportData,
    getEnrichmentStatus: m.getEnrichmentStatus,
    getNftEnrichment: m.getNftEnrichment,
  },
}));
vi.mock("./segment-rules.service", () => ({
  segmentRulesService: {
    explainSegment: m.explainSegment,
    previewRules: m.previewRules,
    listSegmentsPage: m.listSegmentsPage,
  },
}));
vi.mock("@/lib/utils", () => ({ getSelectedOrganizationId: () => "org1" }));

const ctx = { signal: new AbortController().signal } as never;
const run = async (o: { queryFn?: unknown }) =>
  (o.queryFn as (c: unknown) => Promise<unknown>)(ctx);

describe("intelligence key shapes", () => {
  it("match the literals they replaced", () => {
    expect(intelligenceKeys.segments()).toEqual(["intelligence", "segments"]);
    expect(intelligenceKeys.segmentsMetrics()).toEqual([
      "intelligence",
      "segments",
      "metrics",
    ]);
    expect(intelligenceKeys.segmentSavedPages()).toEqual([
      "intelligence",
      "segments",
      "saved-pages",
    ]);
    expect(intelligenceKeys.segmentPreview(null)).toEqual([
      "intelligence",
      "segments",
      "preview",
      null,
    ]);
    expect(intelligenceKeys.segment("s1")).toEqual([
      "intelligence",
      "segments",
      "s1",
    ]);
    expect(intelligenceKeys.segmentExplain("s1")).toEqual([
      "intelligence",
      "segments",
      "s1",
      "explain",
    ]);
    expect(
      intelligenceKeys.segmentProfiles("s1", { page: 2, limit: 25 })
    ).toEqual([
      "intelligence",
      "segments",
      "s1",
      "profiles",
      { page: 2, limit: 25 },
    ]);
    expect(intelligenceKeys.reports()).toEqual(["intelligence", "reports"]);
    expect(intelligenceKeys.reportsMetrics()).toEqual([
      "intelligence",
      "reports",
      "metrics",
    ]);
    expect(intelligenceKeys.reportsSummary()).toEqual([
      "intelligence",
      "reports",
      "summary",
    ]);
    expect(intelligenceKeys.report("r1")).toEqual([
      "intelligence",
      "reports",
      "r1",
    ]);
    expect(intelligenceKeys.queryHistory()).toEqual([
      "intelligence",
      "query",
      "history",
    ]);
    expect(intelligenceKeys.queryStarters()).toEqual([
      "intelligence",
      "query",
      "starters",
    ]);
    expect(intelligenceKeys.queryStatus("q")).toEqual([
      "intelligence",
      "query",
      "q",
      "status",
    ]);
    expect(intelligenceKeys.queryResults("q", { page: 1, limit: 5 })).toEqual([
      "intelligence",
      "query",
      "q",
      "results",
      { page: 1, limit: 5 },
    ]);
    expect(intelligenceKeys.querySummary("q")).toEqual([
      "intelligence",
      "query",
      "q",
      "summary",
    ]);
    expect(intelligenceKeys.queryReportData("q")).toEqual([
      "intelligence",
      "query",
      "q",
      "report-data",
    ]);
    expect(intelligenceKeys.enrichmentStatus()).toEqual([
      "intelligence",
      "enrichment",
      "status",
    ]);
    expect(intelligenceKeys.credits()).toEqual(["intelligence", "credits"]);
  });

  it("queryOptions keys equal the factory keys", () => {
    expect(intelligenceQueries.segment("s1").queryKey).toEqual(
      intelligenceKeys.segment("s1")
    );
    expect(intelligenceQueries.queryHistory().queryKey).toEqual(
      intelligenceKeys.queryHistory()
    );
    expect(
      intelligenceQueries.queryResults("q", { page: 1, limit: 5 }).queryKey
    ).toEqual(intelligenceKeys.queryResults("q", { page: 1, limit: 5 }));
    expect(intelligenceQueries.segmentSavedPages(50).queryKey).toEqual(
      intelligenceKeys.segmentSavedPages()
    );
  });

  it("mutation prefixes cover the keys they must refresh", () => {
    const starts = (key: readonly unknown[], prefix: readonly unknown[]) =>
      prefix.every((seg, i) => key[i] === seg);
    const segs = intelligenceKeys.segments();
    for (const k of [
      intelligenceKeys.segmentsMetrics(),
      intelligenceKeys.segmentSavedPages(),
      intelligenceKeys.segment("s1"),
      intelligenceKeys.segmentProfiles("s1", { page: 1, limit: 25 }),
      intelligenceKeys.segmentList("org1"),
    ]) {
      expect(starts(k, segs)).toBe(true);
    }
    expect(
      starts(
        intelligenceKeys.segmentProfiles("s1", { page: 1, limit: 25 }),
        intelligenceKeys.segmentProfilesRoot("s1")
      )
    ).toBe(true);
    expect(
      starts(
        intelligenceKeys.segmentProfilesRoot("s1"),
        intelligenceKeys.segment("s1")
      )
    ).toBe(true);
    for (const k of [
      intelligenceKeys.report("r1"),
      intelligenceKeys.reportsMetrics(),
      intelligenceKeys.reportsSummary(),
    ]) {
      expect(starts(k, intelligenceKeys.reports())).toBe(true);
    }
  });
});

describe("intelligence queryFns", () => {
  it("segment calls the service with the id and propagates rejection", async () => {
    m.getSegment.mockResolvedValueOnce({ id: "s1" });
    await expect(run(intelligenceQueries.segment("s1"))).resolves.toEqual({
      id: "s1",
    });
    expect(m.getSegment).toHaveBeenCalledWith("s1");
    m.getSegment.mockRejectedValueOnce(new Error("boom"));
    await expect(run(intelligenceQueries.segment("s1"))).rejects.toThrow(
      "boom"
    );
  });

  it("segmentProfiles passes page params", async () => {
    m.getSegmentProfiles.mockResolvedValueOnce({});
    await run(
      intelligenceQueries.segmentProfiles("s1", { page: 3, limit: 25 })
    );
    expect(m.getSegmentProfiles).toHaveBeenCalledWith("s1", {
      page: 3,
      limit: 25,
    });
  });

  it("queryHistory normalises array and envelope shapes", async () => {
    m.getQueryHistory.mockResolvedValueOnce([{ id: 1 }]);
    await expect(run(intelligenceQueries.queryHistory())).resolves.toEqual([
      { id: 1 },
    ]);
    m.getQueryHistory.mockResolvedValueOnce({ items: [{ id: 2 }] });
    await expect(run(intelligenceQueries.queryHistory())).resolves.toEqual([
      { id: 2 },
    ]);
    m.getQueryHistory.mockResolvedValueOnce({});
    await expect(run(intelligenceQueries.queryHistory())).resolves.toEqual([]);
    m.getQueryHistory.mockRejectedValueOnce(new Error("down"));
    await expect(run(intelligenceQueries.queryHistory())).rejects.toThrow(
      "down"
    );
  });

  it("queryStatus/results/summary resolve null without a query id", async () => {
    await expect(
      run(intelligenceQueries.queryStatus(null))
    ).resolves.toBeNull();
    await expect(
      run(intelligenceQueries.queryResults(null, { page: 1, limit: 5 }))
    ).resolves.toBeNull();
    await expect(
      run(intelligenceQueries.querySummary(null))
    ).resolves.toBeNull();
    expect(m.getQueryStatus).not.toHaveBeenCalled();
    m.getQueryResults.mockResolvedValueOnce({ rows: [] });
    await run(intelligenceQueries.queryResults("q", { page: 2, limit: 5 }));
    expect(m.getQueryResults).toHaveBeenCalledWith("q", { page: 2, limit: 5 });
  });

  it("preview throws without rules and forwards the abort signal", async () => {
    await expect(run(intelligenceQueries.segmentPreview(null))).rejects.toThrow(
      "No preview rules"
    );
    const rules = { match: "all", conditions: [] } as never;
    m.previewRules.mockResolvedValueOnce({ total: 1 });
    await run(intelligenceQueries.segmentPreview(rules));
    expect(m.previewRules).toHaveBeenCalledWith(rules, undefined, {
      signal: (ctx as { signal: AbortSignal }).signal,
    });
  });

  it("saved pages follow hasNextPage", async () => {
    const opts = intelligenceQueries.segmentSavedPages(50);
    const next = opts.getNextPageParam as (
      l: unknown,
      p: unknown[]
    ) => number | undefined;
    expect(next({ page: { hasNextPage: true } }, [1])).toBe(2);
    expect(next({ page: { hasNextPage: false } }, [1])).toBeUndefined();
    expect(next({ page: null }, [1])).toBeUndefined();
  });
});

describe("intelligence enabled guards", () => {
  it("is disabled for empty ids and preview without rules", () => {
    expect(intelligenceQueries.segment("").enabled).toBe(false);
    expect(intelligenceQueries.segmentExplain("").enabled).toBe(false);
    expect(intelligenceQueries.segmentProfiles("", { page: 1 }).enabled).toBe(
      false
    );
    expect(intelligenceQueries.report("").enabled).toBe(false);
    expect(intelligenceQueries.queryReportData("").enabled).toBe(false);
    expect(intelligenceQueries.queryStatus(null).enabled).toBe(false);
    expect(intelligenceQueries.segmentPreview(null).enabled).toBe(false);
    expect(intelligenceQueries.segment("s1").enabled).toBe(true);
  });
});

describe("nftEnrichment", () => {
  it("keeps the old per-org key shape and matches the options key", () => {
    expect(intelligenceKeys.nftEnrichment("o1")).toEqual([
      "intelligence",
      "enrichment",
      "nft",
      "o1",
    ]);
    expect(intelligenceKeys.nftEnrichment(null)).toEqual([
      "intelligence",
      "enrichment",
      "nft",
      null,
    ]);
    expect(intelligenceQueries.nftEnrichment("o1").queryKey).toEqual(
      intelligenceKeys.nftEnrichment("o1")
    );
  });

  it("passes the org id (undefined when null) and propagates rejection", async () => {
    m.getNftEnrichment.mockResolvedValueOnce({ includeNfts: true });
    await expect(run(intelligenceQueries.nftEnrichment("o1"))).resolves.toEqual(
      { includeNfts: true }
    );
    expect(m.getNftEnrichment).toHaveBeenLastCalledWith("o1");
    m.getNftEnrichment.mockRejectedValueOnce(new Error("down"));
    await expect(run(intelligenceQueries.nftEnrichment(null))).rejects.toThrow(
      "down"
    );
    expect(m.getNftEnrichment).toHaveBeenLastCalledWith(undefined);
  });
});
