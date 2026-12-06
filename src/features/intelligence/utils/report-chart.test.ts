import { describe, expect, it } from "vitest";

import {
  buildChartConfig,
  canRenderChart,
  initialDisplayType,
  resolveChartKeys,
} from "./report-chart";

describe("initialDisplayType", () => {
  it("keeps bar and pie", () => {
    expect(initialDisplayType({ type: "bar" })).toBe("bar");
    expect(initialDisplayType({ type: "pie" })).toBe("pie");
  });
  it("falls back to line for line or unknown types", () => {
    expect(initialDisplayType({ type: "line" })).toBe("line");
    expect(initialDisplayType({ type: "scatter" as "line" })).toBe("line");
  });
});

describe("resolveChartKeys", () => {
  it("maps axis keys to label/value and back", () => {
    expect(resolveChartKeys({ xKey: "day", yKey: "n" })).toEqual({
      xKey: "day",
      yKey: "n",
      labelKey: "day",
      valueKey: "n",
    });
    expect(resolveChartKeys({ labelKey: "tok", valueKey: "amt" })).toEqual({
      xKey: "tok",
      yKey: "amt",
      labelKey: "tok",
      valueKey: "amt",
    });
  });
  it("resolves to empty strings when keys are missing", () => {
    expect(resolveChartKeys({})).toEqual({
      xKey: "",
      yKey: "",
      labelKey: "",
      valueKey: "",
    });
  });
});

describe("canRenderChart", () => {
  const empty = { xKey: "", yKey: "", labelKey: "", valueKey: "" };
  it("is false when required keys are missing", () => {
    expect(canRenderChart("line", empty)).toBe(false);
    expect(canRenderChart("pie", empty)).toBe(false);
    expect(canRenderChart("bar", { ...empty, xKey: "x" })).toBe(false);
  });
  it("is true when keys are present", () => {
    const keys = { xKey: "x", yKey: "y", labelKey: "x", valueKey: "y" };
    expect(canRenderChart("bar", keys)).toBe(true);
    expect(canRenderChart("pie", keys)).toBe(true);
  });
});

describe("buildChartConfig", () => {
  const keys = { xKey: "d", yKey: "total_usd", labelKey: "d", valueKey: "v" };
  it("labels the y series with a color for axis charts", () => {
    expect(buildChartConfig("line", keys)).toEqual({
      total_usd: { label: "Total Usd", color: "var(--chart-1)" },
    });
  });
  it("labels the value series for pie", () => {
    expect(buildChartConfig("pie", keys)).toEqual({ v: { label: "V" } });
  });
  it("falls back to a generic label", () => {
    expect(
      buildChartConfig("line", {
        xKey: "",
        yKey: "",
        labelKey: "",
        valueKey: "",
      })
    ).toEqual({ "": { label: "Value", color: "var(--chart-1)" } });
  });
});
