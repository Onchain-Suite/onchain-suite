import { describe, expect, it } from "vitest";

import type { ChartSpec } from "../contracts";
import { layoutChanged, withoutChart, withSpan } from "./layout";

const chart = (id: string, span: ChartSpec["span"] = 1): ChartSpec => ({
  id,
  title: id,
  metric: "reach_over_time",
  chart: "line",
  span,
});

describe("layout", () => {
  it("changes one card's width and leaves the others", () => {
    const out = withSpan([chart("a"), chart("b")], "b", 3);
    expect(out.map((c) => c.span)).toEqual([1, 3]);
  });

  it("removes a card, keeping the order of the rest", () => {
    const out = withoutChart([chart("a"), chart("b"), chart("c")], "b");
    expect(out.map((c) => c.id)).toEqual(["a", "c"]);
  });

  it("sees a reorder, a resize and a removal as changes, and the same layout as none", () => {
    const saved = [chart("a"), chart("b", 2)];
    expect(layoutChanged(saved, [chart("a"), chart("b", 2)])).toBe(false);
    expect(layoutChanged(saved, [chart("b", 2), chart("a")])).toBe(true);
    expect(layoutChanged(saved, [chart("a"), chart("b", 3)])).toBe(true);
    expect(layoutChanged(saved, [chart("a")])).toBe(true);
  });
});
