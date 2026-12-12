import { describe, expect, it } from "vitest";

import {
  appendVariantKey,
  clampWeight,
  initialVariantKeys,
  patchVariant,
  reconcileVariantKeys,
  removeVariantKey,
  splitVariants,
  totalWeight,
  variantTag,
  withNewVariant,
  withoutVariant,
} from "./split-variants";

describe("splitVariants", () => {
  it("reads nothing or a non-array as no variants", () => {
    expect(splitVariants(undefined)).toEqual([]);
    expect(splitVariants("x")).toEqual([]);
    expect(splitVariants(null)).toEqual([]);
  });
  it("tolerates malformed entries without inventing a weight", () => {
    expect(splitVariants([null, 5, { label: 3, weight: "abc" }])).toEqual([
      { label: "", weight: 0 },
      { label: "", weight: 0 },
      { label: "3", weight: 0 },
    ]);
  });
  it("keeps real weights", () => {
    expect(splitVariants([{ label: "A", weight: "25" }])).toEqual([
      { label: "A", weight: 25 },
    ]);
  });
});

describe("weights and tags", () => {
  it("totals, with an empty list totalling 0", () => {
    expect(totalWeight([])).toBe(0);
    expect(
      totalWeight([
        { label: "", weight: 30 },
        { label: "", weight: 70 },
      ])
    ).toBe(100);
  });
  it("clamps typed weights to a non-negative number", () => {
    expect(clampWeight("-5")).toBe(0);
    expect(clampWeight("")).toBe(0);
    expect(clampWeight("abc")).toBe(0);
    expect(clampWeight("0")).toBe(0);
    expect(clampWeight("12")).toBe(12);
  });
  it("tags A to Z then wraps", () => {
    expect(variantTag(0)).toBe("A");
    expect(variantTag(25)).toBe("Z");
    expect(variantTag(26)).toBe("A");
  });
});

describe("list edits", () => {
  const vs = [
    { label: "a", weight: 1 },
    { label: "b", weight: 2 },
  ];
  it("patches one row and leaves the input untouched", () => {
    expect(patchVariant(vs, 1, { weight: 9 })).toEqual([
      vs[0],
      { label: "b", weight: 9 },
    ]);
    expect(patchVariant(vs, 5, { weight: 9 })).toEqual(vs);
    expect(vs[1]?.weight).toBe(2);
  });
  it("removes a row, tolerating an out-of-range index", () => {
    expect(withoutVariant(vs, 0)).toEqual([vs[1]]);
    expect(withoutVariant(vs, 9)).toEqual(vs);
  });
  it("appends a blank row with the default share", () => {
    expect(withNewVariant([])).toEqual([{ label: "", weight: 50 }]);
  });
});

describe("variant keys", () => {
  it("mints unique keys", () => {
    const k = initialVariantKeys(3);
    expect(new Set(k.ids).size).toBe(3);
    expect(initialVariantKeys(0)).toEqual({ ids: [], next: 0 });
  });
  it("keeps the other rows' keys when one is removed", () => {
    const k = initialVariantKeys(3);
    expect(removeVariantKey(k, 1).ids).toEqual([k.ids[0], k.ids[2]]);
  });
  it("never reuses a removed row's key for a new row", () => {
    const k = removeVariantKey(initialVariantKeys(2), 1);
    const added = appendVariantKey(k);
    expect(added.ids).toHaveLength(2);
    expect(added.ids[1]).not.toBe("variant-1");
  });
  it("reconciles a count that changed underneath", () => {
    const k = initialVariantKeys(2);
    expect(reconcileVariantKeys(k, 2)).toBe(k);
    expect(reconcileVariantKeys(k, 1).ids).toEqual([k.ids[0]]);
    const grown = reconcileVariantKeys(k, 4);
    expect(grown.ids.slice(0, 2)).toEqual(k.ids);
    expect(new Set(grown.ids).size).toBe(4);
    expect(reconcileVariantKeys(k, 0).ids).toEqual([]);
  });
});
