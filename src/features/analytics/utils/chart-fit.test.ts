import { describe, expect, it } from "vitest";

import type { ChartData, ChartKind } from "../contracts";
import { fitChart, withFit } from "./chart-fit";
import { newChartSpec } from "./chart-spec";

const rows = (n: number): ChartData => ({
  categoryKey: "k",
  rows: Array.from({ length: n }, (_, i) => ({ k: `r${i}`, v: i + 1 })),
  series: [{ key: "v", label: "V" }],
  unit: "count",
  total: null,
});

const PARTS: ChartKind[] = ["hbar", "bar", "donut", "pie", "table"];
const MESSAGES: ChartKind[] = [
  "bar",
  "hbar",
  "donut",
  "pie",
  "number",
  "table",
];
const TREND: ChartKind[] = ["line", "area", "bar", "table"];

describe("fitChart", () => {
  it("gives two values a donut at one column, not a wide bar chart", () => {
    expect(fitChart(MESSAGES, rows(2))).toEqual({ chart: "donut", span: 1 });
  });

  it("keeps rates as bars: a share of a whole is a count thing", () => {
    expect(fitChart(PARTS, { ...rows(3), unit: "percent" })).toEqual({
      chart: "hbar",
      span: 1,
    });
  });

  it("ranks a short list sideways and a long one wide", () => {
    expect(fitChart(PARTS, rows(6))).toEqual({ chart: "hbar", span: 1 });
    expect(fitChart(PARTS, rows(12))).toEqual({ chart: "bar", span: 2 });
    expect(fitChart(PARTS, rows(30))).toEqual({ chart: "bar", span: 3 });
  });

  it("keeps a trend on a time axis and widens it with the points", () => {
    expect(fitChart(TREND, rows(5))).toEqual({ chart: "line", span: 1 });
    expect(fitChart(TREND, rows(12))).toEqual({ chart: "line", span: 2 });
    expect(fitChart(TREND, rows(30))).toEqual({ chart: "line", span: 3 });
  });

  it("does not guess when there is nothing to draw", () => {
    expect(fitChart(MESSAGES, { ...rows(0) })).toBeNull();
    expect(fitChart(MESSAGES, { ...rows(2), emptyReason: "none" })).toBeNull();
    const unknown = {
      ...rows(2),
      rows: [
        { k: "a", v: null },
        { k: "b", v: null },
      ],
    };
    expect(fitChart(MESSAGES, unknown)).toBeNull();
  });
});

describe("withFit", () => {
  const spec = newChartSpec("messages_by_channel");
  it("applies only to a new chart nobody has picked a type for", () => {
    const opts = { allowed: MESSAGES, data: rows(2) };
    expect(withFit(spec, { apply: true, ...opts }).chart).toBe("donut");
    expect(withFit(spec, { apply: false, ...opts })).toBe(spec);
    expect(
      withFit(spec, { apply: true, allowed: MESSAGES, data: undefined })
    ).toBe(spec);
  });
});
