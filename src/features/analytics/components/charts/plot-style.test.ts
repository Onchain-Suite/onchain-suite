import { describe, expect, it } from "vitest";

import { formatPlotValue, seriesExtremes } from "./plot-style";

const rows = (values: Array<number | null>) =>
  values.map((v, i) => ({ x: `p${i}`, v }));

describe("seriesExtremes", () => {
  it("finds the highest and lowest known points", () => {
    const e = seriesExtremes(rows([4, 9, 2, 7]), "v");
    expect(e?.high).toEqual({ index: 1, value: 9 });
    expect(e?.low).toEqual({ index: 2, value: 2 });
  });

  it("skips unknown points rather than reading them as zero", () => {
    const e = seriesExtremes(rows([5, null, 8, null, 6]), "v");
    expect(e?.low.value).toBe(5);
  });

  it("marks nothing on a flat or very short series", () => {
    expect(seriesExtremes(rows([3, 3, 3, 3]), "v")).toBeNull();
    expect(seriesExtremes(rows([1, 9]), "v")).toBeNull();
    expect(seriesExtremes(rows([null, null, null]), "v")).toBeNull();
  });
});

describe("formatPlotValue", () => {
  it("reads a value by its unit", () => {
    expect(formatPlotValue(43.3, "percent")).toBe("43.3%");
    expect(formatPlotValue(12500)).toBe("12.5K");
    expect(formatPlotValue(null)).toBe("-");
  });
});
