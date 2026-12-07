import { describe, expect, it } from "vitest";

import type { AutomationReportRow } from "../automation-report.service";
import {
  axisLabel,
  buildCapturedData,
  buildEngagementData,
  buildFunnelData,
  buildTrendData,
  companyShare,
  formatCount,
  trendDateLabel,
} from "./report-charts";

const row = (over: Partial<AutomationReportRow> = {}): AutomationReportRow => ({
  id: "a",
  name: "Flow",
  status: "active",
  captured: 1,
  optInEmailsSent: 0,
  completionRate: 0,
  delivered: 1,
  opened: 0,
  clicked: 0,
  openRate: 10,
  clickRate: 5,
  statsAvailable: true,
  ...over,
});

describe("axisLabel", () => {
  it("keeps names at the limit and truncates beyond it", () => {
    expect(axisLabel("abcd", 4)).toBe("abcd");
    expect(axisLabel("abcde", 4)).toBe("abc…");
    expect(axisLabel("")).toBe("");
  });
});

describe("trendDateLabel", () => {
  it("returns malformed input unchanged", () => {
    expect(trendDateLabel("not-a-date")).toBe("not-a-date");
    expect(trendDateLabel("")).toBe("");
  });
  it("formats a UTC day", () => {
    expect(trendDateLabel("2026-10-26")).toMatch(/26/);
  });
});

describe("buildTrendData", () => {
  it("sums totals and keeps real zeros", () => {
    const out = buildTrendData([
      { date: "2026-10-26", entries: 0, delivered: 0, opened: 0, clicked: 0 },
      { date: "2026-10-27", entries: 3, delivered: 2, opened: 0, clicked: 0 },
    ]);
    expect(out.totalEntries).toBe(3);
    expect(out.totalDelivered).toBe(2);
    expect(out.data[0].entries).toBe(0);
  });
  it("handles an empty series", () => {
    expect(buildTrendData([])).toEqual({
      data: [],
      totalEntries: 0,
      totalDelivered: 0,
    });
  });
});

describe("companyShare", () => {
  it("is 0 only when there are no emails", () => {
    expect(companyShare(0, 0)).toBe(0);
    expect(companyShare(0, 10)).toBe(0);
    expect(companyShare(5, 10)).toBe(50);
  });
});

describe("buildFunnelData", () => {
  it("keeps zeros as zeros, in funnel order", () => {
    expect(buildFunnelData(5, 0, 0).map((s) => s.value)).toEqual([5, 0, 0]);
  });
});

describe("buildCapturedData", () => {
  it("drops rows with no enrolments and does not mutate input", () => {
    const rows = [row({ id: "a", captured: 0 }), row({ id: "b", captured: 2 })];
    const out = buildCapturedData(rows);
    expect(out.data).toHaveLength(1);
    expect(rows[0].id).toBe("a");
  });
  it("folds the tail into one Other bar", () => {
    const rows = [5, 4, 3, 2].map((captured, i) =>
      row({ id: String(i), name: `n${i}`, captured })
    );
    const out = buildCapturedData(rows, 2);
    expect(out.data.map((d) => d.name)).toEqual(["n0", "n1", "Other (2)"]);
    expect(out.data[2].captured).toBe(5);
    expect(out.shownCount).toBe(2);
    expect(out.restCount).toBe(2);
  });
  it("is empty for no rows", () => {
    expect(buildCapturedData([]).data).toEqual([]);
  });
});

describe("buildEngagementData", () => {
  it("excludes unknown rates and rows without delivery or stats", () => {
    const out = buildEngagementData([
      row({ id: "1", openRate: null }),
      row({ id: "2", clickRate: null }),
      row({ id: "3", delivered: 0 }),
      row({ id: "4", statsAvailable: false }),
      row({ id: "5", name: "ok", openRate: 0, clickRate: 0 }),
    ]);
    expect(out).toEqual([{ name: "ok", openRate: 0, clickRate: 0 }]);
  });
  it("sorts by open rate, rounds to 1dp and honours the limit", () => {
    const out = buildEngagementData(
      [
        row({ name: "a", openRate: 10.04 }),
        row({ name: "b", openRate: 50.06 }),
        row({ name: "c", openRate: 20 }),
      ],
      2
    );
    expect(out.map((o) => o.name)).toEqual(["b", "c"]);
    expect(out[0].openRate).toBe(50.1);
  });
});

describe("formatCount", () => {
  it("formats zero", () => {
    expect(formatCount(0)).toBe("0");
  });
});
