import { describe, expect, it } from "vitest";

import { axisLabel, formatCount } from "./report-chart-format";

describe("axisLabel", () => {
  it("keeps names at the limit and truncates beyond it", () => {
    expect(axisLabel("abcd", 4)).toBe("abcd");
    expect(axisLabel("abcde", 4)).toBe("abc…");
    expect(axisLabel("")).toBe("");
  });
});

describe("formatCount", () => {
  it("keeps a real 0 as 0 and groups thousands", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(1234)).toBe((1234).toLocaleString());
  });
});
