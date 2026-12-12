import { describe, expect, it } from "vitest";

import { readAmountDecimals } from "./amount-decimals";

describe("readAmountDecimals", () => {
  it("defaults to 18 when unset", () => {
    expect(readAmountDecimals(undefined)).toBe(18);
    expect(readAmountDecimals(null)).toBe(18);
    expect(readAmountDecimals("")).toBe(18);
  });

  it("keeps a real 0 as 0", () => {
    expect(readAmountDecimals(0)).toBe(0);
    expect(readAmountDecimals("0")).toBe(0);
  });

  it("reads numbers and numeric strings in range", () => {
    expect(readAmountDecimals(6)).toBe(6);
    expect(readAmountDecimals("9")).toBe(9);
    expect(readAmountDecimals(36)).toBe(36);
  });

  it("is invalid (null), not 0, for garbage and out-of-range values", () => {
    for (const bad of ["abc", " ", -1, 37, 1.5, Number.NaN, {}, [], true]) {
      expect(readAmountDecimals(bad)).toBeNull();
    }
  });
});
