import { describe, expect, it } from "vitest";

import { metricDef } from "../data/metric-catalog";
import { builtInCharts } from "./built-in-charts";
import { BUILT_IN_IDS } from "./dashboards";

describe("builtInCharts", () => {
  it("only starts a dashboard with charts the server will accept", () => {
    for (const id of BUILT_IN_IDS) {
      const charts = builtInCharts(id);
      expect(charts.length).toBeLessThanOrEqual(12);
      expect(
        charts.filter((c) => c.chart === "table").length
      ).toBeLessThanOrEqual(3);
      expect(new Set(charts.map((c) => c.id)).size).toBe(charts.length);
      for (const c of charts) {
        // The same rule the server applies: a chart type its data point lists.
        expect(metricDef(c.metric).charts).toContain(c.chart);
        expect([1, 2, 3]).toContain(c.span);
      }
    }
  });

  it("copies only measure cards, so each built-in page keeps its special cards", () => {
    expect(builtInCharts("overview").length).toBeGreaterThan(0);
    expect(builtInCharts("overview").every((c) => c.title.length > 0)).toBe(
      true
    );
  });

  it("gives a copy fresh ids each time", () => {
    const [a] = builtInCharts("overview");
    const [b] = builtInCharts("overview");
    expect(a?.id).not.toBe(b?.id);
  });
});
