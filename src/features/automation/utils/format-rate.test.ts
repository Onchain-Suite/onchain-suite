import { describe, expect, it } from "vitest";

import { formatRate } from "./format-rate";

describe("formatRate", () => {
  it("rounds to one decimal and drops a trailing .0", () => {
    expect(formatRate(16)).toBe("16%");
    expect(formatRate(12.54)).toBe("12.5%");
    expect(formatRate(41.25)).toBe("41.3%");
    expect(formatRate(0)).toBe("0%");
  });

  it("is a dash when the rate is unknown", () => {
    expect(formatRate(null)).toBe("-");
    expect(formatRate(Number.NaN)).toBe("-");
  });
});
