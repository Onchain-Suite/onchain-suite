import { describe, expect, it } from "vitest";

import {
  extractProfileRows,
  extractTotalItems,
  toContactOptions,
} from "./audience-step-contacts";

describe("extractProfileRows", () => {
  it("accepts a bare array or an items/data envelope", () => {
    expect(extractProfileRows([{ id: "a" }])).toHaveLength(1);
    expect(extractProfileRows({ items: [{ id: "a" }] })).toHaveLength(1);
    expect(
      extractProfileRows({ data: [{ id: "a" }, { id: "b" }] })
    ).toHaveLength(2);
    expect(extractProfileRows(null)).toEqual([]);
  });
});

describe("toContactOptions", () => {
  it("drops profiles with no id or no channel at all", () => {
    expect(
      toContactOptions([{ id: " ", email: "a@x.com" }, { id: "1" }])
    ).toEqual([]);
  });

  it("keeps a real email and trims the id", () => {
    const [c] = toContactOptions([{ id: " 1 ", email: " a@x.com " }]);
    expect(c).toMatchObject({ id: "1", email: "a@x.com" });
  });
});

describe("extractTotalItems", () => {
  it("returns the meta total or null", () => {
    expect(extractTotalItems({ meta: { totalItems: 9 } })).toBe(9);
    expect(extractTotalItems({})).toBeNull();
  });
});
