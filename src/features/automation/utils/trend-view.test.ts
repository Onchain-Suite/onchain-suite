import { describe, expect, it } from "vitest";

import { buildTrendView, trendLabel } from "./trend-view";
import type { AutomationTimeSeriesPoint } from "@/features/automation/automation.service";

const split = (c: number, n: number, u: number) => ({
  company: { entries: c, delivered: c * 2 },
  nonCompany: { entries: n, delivered: n * 2 },
  unknown: { entries: u, delivered: u * 2 },
});

const point = (
  date: string,
  byKind?: AutomationTimeSeriesPoint["byKind"]
): AutomationTimeSeriesPoint => ({
  date,
  entries: byKind
    ? byKind.company.entries +
      byKind.nonCompany.entries +
      byKind.unknown.entries
    : 0,
  delivered: byKind
    ? byKind.company.delivered +
      byKind.nonCompany.delivered +
      byKind.unknown.delivered
    : 0,
  opened: 0,
  clicked: 0,
  byKind,
});

const series = [
  point("2026-11-29", split(1, 2, 1)),
  point("2026-11-30", split(3, 0, 0)),
  point("2026-12-01", split(0, 4, 2)),
];

describe("buildTrendView", () => {
  it("all contacts by day is the series unchanged", () => {
    const view = buildTrendView(series, "all", "day");
    expect(view.points.map((p) => [p.key, p.entries, p.delivered])).toEqual([
      ["2026-11-29", 4, 8],
      ["2026-11-30", 3, 6],
      ["2026-12-01", 6, 12],
    ]);
    expect(view.available).toBe(true);
  });

  it("isolates one side and reports the unknown it left out", () => {
    const view = buildTrendView(series, "company", "day");
    expect(view.points.map((p) => p.entries)).toEqual([1, 3, 0]);
    expect(view.unknown).toEqual({ entries: 3, delivered: 6 });
  });

  it("sums whole UTC months exactly", () => {
    const view = buildTrendView(series, "nonCompany", "month");
    expect(view.points.map((p) => [p.key, p.entries, p.delivered])).toEqual([
      ["2026-11", 2, 4],
      ["2026-12", 4, 8],
    ]);
  });

  it("a side of the split with no split data is unavailable, not zero", () => {
    const view = buildTrendView([point("2026-12-01")], "company", "day");
    expect(view.available).toBe(false);
  });
});

describe("trendLabel", () => {
  it("labels months with the year", () => {
    expect(trendLabel("2026-12")).toMatch(/2026/);
    expect(trendLabel("bad")).toBe("bad");
  });
});
