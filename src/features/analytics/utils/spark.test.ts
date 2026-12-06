import { describe, expect, it } from "vitest";

import { sparkPath } from "./spark";

describe("sparkPath", () => {
  it("draws left to right, highest point at the top margin", () => {
    const { line, area } = sparkPath([0, 10], 280, 56);
    expect(line).toBe("M0.0 52.0 L280.0 6.0");
    expect(area).toBe("M0.0 52.0 L280.0 6.0 L280 56 L0 56 Z");
  });

  it("lays a flat series along the floor, inside the box", () => {
    expect(sparkPath([5, 5, 5], 100, 56).line).toBe(
      "M0.0 52.0 L50.0 52.0 L100.0 52.0"
    );
  });
});
