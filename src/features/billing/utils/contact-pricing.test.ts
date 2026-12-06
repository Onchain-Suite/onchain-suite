import { describe, expect, it } from "vitest";

import {
  normalizeContactPricing,
  num,
  SUITE_TIER_ANCHORS,
} from "./contact-pricing";

describe("num", () => {
  it("reads numbers and numeric strings", () => {
    expect(num(0)).toBe(0);
    expect(num("12.5")).toBe(12.5);
  });

  it("treats null, empty, NaN, booleans and junk as unknown, never 0", () => {
    for (const v of [
      null,
      undefined,
      "",
      "  ",
      "abc",
      NaN,
      Infinity,
      true,
      [],
    ]) {
      expect(num(v)).toBeNull();
    }
  });
});

describe("normalizeContactPricing", () => {
  it("returns a null quote (not a $0 quote) for an empty payload", () => {
    expect(normalizeContactPricing({}).quote).toBeNull();
    expect(normalizeContactPricing(null).quote).toBeNull();
  });

  it("returns a null quote for a malformed price", () => {
    const bad = { quote: { contacts: 5000, monthlyPrice: "n/a" } };
    expect(normalizeContactPricing(bad).quote).toBeNull();
    expect(
      normalizeContactPricing({ quote: { contacts: 5000, monthlyPrice: null } })
        .quote
    ).toBeNull();
  });

  it("keeps a real $0 quote", () => {
    const q = normalizeContactPricing({
      quote: { contacts: 10, monthlyPrice: 0 },
    }).quote;
    expect(q?.monthlyPrice).toBe(0);
  });

  it("keeps the shelf anchors as labelled reference stops", () => {
    expect(SUITE_TIER_ANCHORS.map((a) => a.monthlyPrice)).toEqual([
      39, 349, 1_622,
    ]);
  });
});
