import { describe, expect, it } from "vitest";

import { formatDurationMs, readStatsOverview } from "./stats-overview";

describe("readStatsOverview", () => {
  it("reads the goal numbers the stats endpoint serves", () => {
    const o = readStatsOverview({
      entries: 200,
      completed: 50,
      completionRate: 25,
      conversions: 10,
      conversionRate: 5,
      goalConversions: 30,
      goalConversionRate: 15,
      revenue: "12.5",
    });
    expect(o).toMatchObject({
      entries: 200,
      goalConversions: 30,
      goalConversionRate: 15,
      revenue: 12.5,
    });
    expect("medianTimeToGoalMs" in o).toBe(false);
  });

  it("derives a goal rate when only the count came back", () => {
    expect(
      readStatsOverview({ entries: 3, goalConversions: 1 }).goalConversionRate
    ).toBe(33.3);
  });

  it("is all zeros for nothing, and keeps a real median only", () => {
    expect(readStatsOverview(undefined)).toMatchObject({
      entries: 0,
      goalConversionRate: 0,
    });
    expect(
      readStatsOverview({ medianTimeToGoalMs: null }).medianTimeToGoalMs
    ).toBeUndefined();
    expect(
      readStatsOverview({ medianTimeToGoalMs: "5" }).medianTimeToGoalMs
    ).toBeUndefined();
    expect(
      readStatsOverview({ medianTimeToGoalMs: 5000 }).medianTimeToGoalMs
    ).toBe(5000);
  });
});

describe("formatDurationMs", () => {
  it("reads at a glance", () => {
    expect(formatDurationMs(10_000)).toBe("<1m");
    expect(formatDurationMs(45 * 60_000)).toBe("45m");
    expect(formatDurationMs(200 * 60_000)).toBe("3h 20m");
    expect(formatDurationMs(52 * 3_600_000)).toBe("2d 4h");
    expect(formatDurationMs(48 * 3_600_000)).toBe("2d");
  });
});
