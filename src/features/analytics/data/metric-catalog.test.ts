import { describe, expect, it } from "vitest";

import { metricDef } from "./metric-catalog";

describe("metric catalog", () => {
  it("does not offer a pie or donut for reachability: its groups overlap, so they are not parts of one whole", () => {
    const { charts } = metricDef("reachability");
    expect(charts).not.toContain("pie");
    expect(charts).not.toContain("donut");
    expect(charts[0]).toBe("hbar");
  });
});
