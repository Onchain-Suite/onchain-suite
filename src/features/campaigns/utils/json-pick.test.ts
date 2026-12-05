import { describe, expect, it } from "vitest";

import { pickBooleanLike, pickString, toArray, unwrapData } from "./json-pick";

describe("json-pick", () => {
  it("unwraps a data envelope and leaves other payloads alone", () => {
    expect(unwrapData({ data: [1] })).toEqual([1]);
    expect(unwrapData({ other: 1 })).toEqual({ other: 1 });
    expect(unwrapData(null)).toBeNull();
  });

  it("reads lists from arrays, items and data", () => {
    expect(toArray([1, 2])).toEqual([1, 2]);
    expect(toArray({ items: [1] })).toEqual([1]);
    expect(toArray({ data: { data: [2] } })).toEqual([2]);
    expect(toArray({ nope: true })).toEqual([]);
  });

  it("picks the first non-blank string, trimmed", () => {
    expect(pickString("  ", undefined, " a ", "b")).toBe("a");
    expect(pickString(1, "")).toBeUndefined();
  });

  it("reads boolean-like values", () => {
    expect(pickBooleanLike(true)).toBe(true);
    expect(pickBooleanLike(0)).toBe(false);
    expect(pickBooleanLike(2, "Enabled")).toBe(true);
    expect(pickBooleanLike("pending")).toBe(false);
    expect(pickBooleanLike("maybe", null)).toBeUndefined();
  });
});
