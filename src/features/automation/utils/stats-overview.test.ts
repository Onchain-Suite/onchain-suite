import { describe, expect, it } from "vitest";

import {
  completionDetails,
  formatDurationLong,
  goalName,
  medianTimeToGoalText,
  readStatsOverview,
} from "./stats-overview";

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

  it("reads unknown revenue as null, never $0", () => {
    // Backend #1110 sends null when it cannot value a conversion; an older
    // backend may not send the field at all.
    expect(readStatsOverview({ entries: 1, revenue: null }).revenue).toBeNull();
    expect(readStatsOverview({ entries: 1 }).revenue).toBeNull();
    expect(readStatsOverview({ entries: 1, revenue: 0 }).revenue).toBe(0);
  });

  it("derives a goal rate when only the count came back", () => {
    expect(
      readStatsOverview({ entries: 3, goalConversions: 1 }).goalConversionRate
    ).toBe(33.3);
  });

  it("is unknown (null) for nothing, never 0, and keeps a real median only", () => {
    expect(readStatsOverview(undefined)).toMatchObject({
      entries: null,
      completionRate: null,
      conversionRate: null,
      goalConversionRate: null,
      conversions: 0,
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

describe("readStatsOverview unknown vs zero", () => {
  it("keeps a real 0 entries and 0 rates as 0", () => {
    expect(
      readStatsOverview({ entries: 0, completionRate: 0, conversionRate: 0 })
    ).toMatchObject({ entries: 0, completionRate: 0, conversionRate: 0 });
  });

  it("derives a missing rate from real counts and leaves it unknown otherwise", () => {
    expect(
      readStatsOverview({ entries: 200, conversions: 50 }).conversionRate
    ).toBe(25);
    expect(
      readStatsOverview({ entries: 0, conversions: 5 }).conversionRate
    ).toBeNull();
  });
});

describe("readStatsOverview goal block", () => {
  it("reads the v2.5 goal and splits", () => {
    const o = readStatsOverview({
      entries: 1000,
      completed: 887,
      completionRate: 88.7,
      goalConversions: 412,
      goalConversionRate: 41.2,
      goal: {
        entered: 1000,
        reached: 412,
        conversionRate: 41.2,
        medianTimeToGoalMs: 100_800_000,
        timedConversions: 400,
        denominator: "entries",
      },
      splits: [
        {
          nodeId: "split-1",
          winnerMetric: "clicks",
          winnerMetricSource: "configured",
          variants: [],
          recommendation: { status: "insufficient_data" },
        },
      ],
    });
    expect(o.goal).toEqual({
      entered: 1000,
      reached: 412,
      conversionRate: 41.2,
      medianTimeToGoalMs: 100_800_000,
      timedConversions: 400,
      denominator: "entries",
    });
    expect(o.splits.map((s) => s.nodeId)).toEqual(["split-1"]);
    expect(medianTimeToGoalText(o)).toBe("1 day 4 hours");
  });

  it("keeps a null median as null, and says so", () => {
    const o = readStatsOverview({
      entries: 10,
      goalConversions: 0,
      goal: { reached: 0, medianTimeToGoalMs: null },
    });
    expect(o.goal?.medianTimeToGoalMs).toBeNull();
    expect(o.goal?.entered).toBe(10);
    expect(medianTimeToGoalText(o)).toBe("Not enough data");
  });

  it("has no goal block or splits on an older backend", () => {
    const o = readStatsOverview({ entries: 3, goalConversions: 1 });
    expect(o.goal).toBeUndefined();
    expect(o.splits).toEqual([]);
    expect(medianTimeToGoalText(o)).toBeNull();
    expect(
      medianTimeToGoalText(readStatsOverview({ medianTimeToGoalMs: 60_000 }))
    ).toBe("1 minute");
  });
});

describe("formatDurationLong", () => {
  it("writes the two largest units out", () => {
    expect(formatDurationLong(10_000)).toBe("Less than a minute");
    expect(formatDurationLong(45 * 60_000)).toBe("45 minutes");
    expect(formatDurationLong(60 * 60_000)).toBe("1 hour");
    expect(formatDurationLong(200 * 60_000)).toBe("3 hours 20 minutes");
    expect(formatDurationLong(28 * 3_600_000)).toBe("1 day 4 hours");
    expect(formatDurationLong(48 * 3_600_000)).toBe("2 days");
    expect(formatDurationLong(49 * 3_600_000)).toBe("2 days 1 hour");
  });
});

describe("goalName", () => {
  it("names a single event goal, and nothing else", () => {
    expect(
      goalName({
        kind: "event",
        event: "passport_completed",
        op: "happened",
        since: "entry",
      })
    ).toBe("passport completed");
    expect(
      goalName({
        kind: "event",
        event: "passport_completed",
        op: "not_happened",
        since: "entry",
      })
    ).toBeNull();
    expect(
      goalName({ kind: "field", key: "points", op: "gt", value: 1 })
    ).toBeNull();
    expect(
      goalName({
        all: [{ kind: "event", event: "a", op: "happened", since: "entry" }],
      })
    ).toBeNull();
  });
});

describe("completionDetails", () => {
  // Prod, 2026-12-02: 3 entered, 2 left at the goal, the tile read 100%.
  it("shows who left early instead of counting them as completed", () => {
    expect(
      completionDetails({ completed: 1, exitedAtGoal: 2, exitedByRule: 0 })
    ).toEqual(["1 reached the last step", "2 left early at the goal"]);
  });

  it("lists exit-rule exits when there are any", () => {
    expect(
      completionDetails({ completed: 0, exitedAtGoal: 0, exitedByRule: 3 })
    ).toEqual(["0 reached the last step", "3 left by an exit rule"]);
  });

  it("is one line when nobody left early, or on an older backend", () => {
    expect(
      completionDetails(
        readStatsOverview({ entries: 4, completed: 4, completionRate: 100 })
      )
    ).toEqual(["4 reached the last step"]);
  });
});

describe("readStatsOverview emailKinds", () => {
  it("reads the distinct-contact email kinds", () => {
    const o = readStatsOverview({
      entries: 230,
      emailKinds: {
        company: 41,
        personal: 120,
        disposable: 3,
        wallet_placeholder: 57,
        invalid: 2,
        unknown: 1,
        total: 224,
      },
    });
    expect(o.emailKinds).toMatchObject({ company: 41, total: 224 });
  });

  it("is null when the backend could not count, or is older", () => {
    expect(readStatsOverview({ emailKinds: null }).emailKinds).toBeNull();
    expect(readStatsOverview({ entries: 5 }).emailKinds).toBeNull();
  });
});
