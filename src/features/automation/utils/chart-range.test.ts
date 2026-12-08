import { describe, expect, it } from "vitest";

import {
  chartRangeDays,
  chartRangeLabel,
  chartRangeQuery,
  DEFAULT_CHART_RANGE,
  keyToPickedDay,
  parseDayKey,
  pickedDayToKey,
  readChartRange,
} from "./chart-range";

const NOW = new Date("2026-12-08T22:30:00.000Z");
const url = (
  chartRange: string,
  chartFrom: string | null,
  chartTo: string | null
) =>
  ({ chartRange, chartFrom, chartTo }) as Parameters<typeof readChartRange>[0];

describe("readChartRange", () => {
  it("defaults to the last 30 days", () => {
    expect(readChartRange(url("30d", null, null), NOW)).toEqual(
      DEFAULT_CHART_RANGE
    );
  });

  it("keeps a valid custom range, both days included", () => {
    expect(
      readChartRange(url("custom", "2026-11-01", "2026-11-30"), NOW)
    ).toEqual({
      kind: "custom",
      from: "2026-11-01",
      to: "2026-11-30",
    });
  });

  it("clamps a future end to today, as the backend does", () => {
    expect(
      readChartRange(url("custom", "2026-12-01", "2027-02-01"), NOW)
    ).toEqual({
      kind: "custom",
      from: "2026-12-01",
      to: "2026-12-08",
    });
  });

  it.each([
    ["missing days", url("custom", null, "2026-11-30")],
    ["impossible day", url("custom", "2026-02-30", "2026-03-02")],
    ["reversed", url("custom", "2026-11-30", "2026-11-01")],
    ["starts in the future", url("custom", "2026-12-20", "2026-12-25")],
    ["longer than 366 days", url("custom", "2024-01-01", "2026-01-01")],
    ["an ISO instant", url("custom", "2026-11-01T00:00:00Z", "2026-11-30")],
  ])(
    "falls back to the default for %s, never a different range",
    (_, state) => {
      expect(readChartRange(state, NOW)).toEqual(DEFAULT_CHART_RANGE);
    }
  );
});

describe("chartRangeQuery", () => {
  it("sends a preset as period and a custom range as from/to", () => {
    expect(chartRangeQuery({ kind: "preset", preset: "7d" })).toEqual({
      period: "7days",
    });
    expect(
      chartRangeQuery({ kind: "custom", from: "2026-11-01", to: "2026-11-02" })
    ).toEqual({
      from: "2026-11-01",
      to: "2026-11-02",
    });
  });
});

describe("chartRangeDays", () => {
  it("a preset ends today and spans exactly its days", () => {
    expect(chartRangeDays({ kind: "preset", preset: "7d" }, NOW)).toEqual({
      from: "2026-12-02",
      to: "2026-12-08",
    });
  });
});

describe("chartRangeLabel", () => {
  it("names presets and shows the last included day of a custom range", () => {
    expect(chartRangeLabel({ kind: "preset", preset: "90d" })).toBe(
      "Last 90 days"
    );
    const label = chartRangeLabel(
      { kind: "custom", from: "2026-11-01", to: "2026-11-30" },
      "en-GB"
    );
    expect(label).toContain("30");
    expect(label).not.toContain("1 Dec");
  });
});

describe("day keys", () => {
  it("rejects impossible days and round-trips through the picker", () => {
    expect(parseDayKey("2026-02-29")).toBeNull();
    expect(parseDayKey("2028-02-29")).not.toBeNull();
    const picked = keyToPickedDay("2026-11-15") as Date;
    expect(pickedDayToKey(picked)).toBe("2026-11-15");
  });
});
