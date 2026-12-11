import { describe, expect, it } from "vitest";

import type { Dashboard } from "../contracts";
import { BUILT_IN_LAYOUTS } from "../data/builtin-layouts";
import { composeCharts } from "./compose-charts";
import { BUILT_IN_IDS } from "./dashboards";

const base = (over: Partial<Dashboard>): Dashboard => ({
  id: "custom-1",
  name: "Mine",
  builtIn: false,
  chartCount: 0,
  createdAt: null,
  updatedAt: null,
  locked: false,
  period: "30d",
  charts: [],
  ...over,
});

const chart = (id: string) =>
  ({
    id,
    title: id,
    metric: "reach_over_time",
    chart: "line",
    span: 1,
  }) as const;

describe("composeCharts", () => {
  it("returns a custom dashboard's own charts, in order", () => {
    const d = base({ charts: [chart("a"), chart("b")] });
    expect(composeCharts(d).map((c) => c.id)).toEqual(["a", "b"]);
  });

  it("puts a built-in tab's measure cards before the user's charts", () => {
    const d = base({ id: "overview", builtIn: true, charts: [chart("mine")] });
    const ids = composeCharts(d).map((c) => c.id);
    expect(ids[ids.length - 1]).toBe("mine");
    expect(ids.length).toBeGreaterThan(1);
  });

  it("keeps each built-in card's width, with full as 3 columns", () => {
    for (const id of BUILT_IN_IDS) {
      const expected = BUILT_IN_LAYOUTS[id].flatMap((c) =>
        c.kind === "metric" ? [c.span === "full" ? 3 : c.span] : []
      );
      const spans = composeCharts(base({ id, builtIn: true })).map(
        (c) => c.span
      );
      expect(spans).toEqual(expected);
    }
  });
});
