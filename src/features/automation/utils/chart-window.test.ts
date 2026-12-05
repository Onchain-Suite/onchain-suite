import { describe, expect, it } from "vitest";

import {
  chartIndex,
  formatWindowLabel,
  isDayInWindow,
  isoToPickedDay,
  isoToPickedLastDay,
  pickedDayToIso,
  pickedLastDayToIso,
  windowDayRange,
  windowFromDays,
  windowFromIndices,
} from "./chart-window";

const data = [
  { date: "2026-12-01" },
  { date: "2026-12-02" },
  { date: "2026-12-03" },
  { date: "2026-12-04" },
  { date: "2026-12-05" },
  { date: "-" },
];

describe("window selection", () => {
  it("a click selects that whole UTC day", () => {
    expect(windowFromIndices(data, 2)).toEqual({
      from: "2026-12-03T00:00:00.000Z",
      to: "2026-12-04T00:00:00.000Z",
    });
  });

  it("a drag covers both ends whichever way it went", () => {
    const forward = windowFromIndices(data, 2, 4);
    const backward = windowFromIndices(data, 4, 2);
    expect(forward).toEqual({
      from: "2026-12-03T00:00:00.000Z",
      to: "2026-12-06T00:00:00.000Z",
    });
    expect(backward).toEqual(forward);
  });

  it("refuses indices off the data or on a non-day bucket", () => {
    expect(windowFromIndices(data, null)).toBeNull();
    expect(windowFromIndices(data, 9)).toBeNull();
    expect(windowFromIndices(data, 5)).toBeNull();
    expect(windowFromDays("2026-12-01", "garbage")).toBeNull();
  });

  it("reads Recharts' active index whether number or string", () => {
    expect(chartIndex(3)).toBe(3);
    expect(chartIndex("3")).toBe(3);
    expect(chartIndex(undefined)).toBeNull();
    expect(chartIndex("x")).toBeNull();
    expect(chartIndex(-1)).toBeNull();
  });

  it("knows which days fall inside [from, to)", () => {
    const w = windowFromIndices(data, 1, 2) ?? { from: null, to: null };
    expect(isDayInWindow("2026-12-01", w)).toBe(false);
    expect(isDayInWindow("2026-12-02", w)).toBe(true);
    expect(isDayInWindow("2026-12-03", w)).toBe(true);
    expect(isDayInWindow("2026-12-04", w)).toBe(false);
    expect(windowDayRange(data, w)).toEqual({
      first: "2026-12-02",
      last: "2026-12-03",
    });
    expect(windowDayRange(data, { from: null, to: null })).toBeNull();
    expect(
      windowDayRange(data, {
        from: "2025-01-01T00:00:00.000Z",
        to: "2025-01-02T00:00:00.000Z",
      })
    ).toBeNull();
  });
});

describe("window label", () => {
  const thisYear = new Date().getUTCFullYear();
  const day = (d: string) => `${thisYear}-${d}T00:00:00.000Z`;

  it("reads as a day range, showing the last included day", () => {
    // ICU versions differ on the spacing around the range dash.
    expect(
      formatWindowLabel(
        { from: day("12-03"), to: day("12-06") },
        "en-GB"
      ).replace(/\s/g, "")
    ).toBe("3–5Dec");
  });

  it("reads as one day for a click", () => {
    expect(
      formatWindowLabel({ from: day("12-04"), to: day("12-05") }, "en-GB")
    ).toBe("4 Dec");
  });

  it("handles open ends and nothing", () => {
    expect(formatWindowLabel({ from: day("12-04"), to: null }, "en-GB")).toBe(
      "From 4 Dec"
    );
    expect(formatWindowLabel({ from: null, to: day("12-05") }, "en-GB")).toBe(
      "Until 4 Dec"
    );
    expect(formatWindowLabel({ from: null, to: null })).toBe("");
  });

  it("names the year when it is not this one", () => {
    expect(
      formatWindowLabel(
        { from: "2024-12-03T00:00:00.000Z", to: "2024-12-06T00:00:00.000Z" },
        "en-GB"
      )
    ).toContain("2024");
  });
});

describe("date picker <-> window", () => {
  it("maps a picked local day to that UTC day and back", () => {
    const picked = new Date(2026, 11, 3);
    expect(pickedDayToIso(picked)).toBe("2026-12-03T00:00:00.000Z");
    expect(isoToPickedDay("2026-12-03T00:00:00.000Z")).toEqual(picked);
  });

  it("maps an inclusive last day to the exclusive end and back", () => {
    const last = new Date(2026, 11, 5);
    expect(pickedLastDayToIso(last)).toBe("2026-12-06T00:00:00.000Z");
    expect(isoToPickedLastDay("2026-12-06T00:00:00.000Z")).toEqual(last);
    expect(isoToPickedLastDay(null)).toBeUndefined();
  });
});
