import { describe, expect, it } from "vitest";

import { formatStatValue, statDetail, statHeadline } from "./report-stats";

describe("report stats", () => {
  it("headlines an average for rate-like columns, a total otherwise", () => {
    const rate = {
      key: "open_rate",
      count: 4,
      aggregate: "avg" as const,
      sum: 1.2,
      avg: 0.3,
      min: 0.1,
      max: 0.5,
    };
    expect(statHeadline(rate)).toEqual({ label: "Average", value: 0.3 });
    const volume = {
      key: "volume_usd",
      count: 2,
      sum: 10,
      avg: 5,
      min: 4,
      max: 6,
    };
    expect(statHeadline(volume)).toEqual({ label: "Total", value: 10 });
  });

  it("formats in the column's unit", () => {
    expect(formatStatValue("volume_usd", 1234567, { compact: true })).toBe(
      "$1.2M"
    );
    expect(formatStatValue("volume_usd", 12.5)).toBe("$12.50");
    expect(formatStatValue("tx_count", 12345.4)).toBe("12,345");
    expect(formatStatValue("score", 0.001)).toBe("<0.01");
  });

  it("says how many rows the figure covers", () => {
    expect(
      statDetail({ key: "tx_count", count: 1, sum: 3, avg: 3, min: 3, max: 3 })
    ).toBe("Avg 3 · Min 3 · Max 3 · 1 row");
  });
});
