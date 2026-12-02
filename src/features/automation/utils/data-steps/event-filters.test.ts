import { describe, expect, it } from "vitest";

import { readWhereList, toTriggerFilters } from "./event-filters";

describe("readWhereList", () => {
  it("reads both spellings of the operator", () => {
    expect(
      readWhereList([
        { path: "tier", operator: "eq", value: "gold" },
        { path: "count", op: "GTE", value: 3 },
      ])
    ).toEqual([
      { path: "tier", op: "eq", value: "gold" },
      { path: "count", op: "gte", value: 3 },
    ]);
  });

  it("reads the object shorthand as equality filters", () => {
    expect(readWhereList({ source: "app" })).toEqual([
      { path: "source", op: "eq", value: "app" },
    ]);
  });

  it("never throws on junk and defaults an unknown operator to eq", () => {
    expect(readWhereList(null)).toEqual([]);
    expect(readWhereList("x")).toEqual([]);
    expect(readWhereList([1, { path: "a", op: "??" }])).toEqual([
      { path: "a", op: "eq" },
    ]);
  });
});

describe("toTriggerFilters", () => {
  it("writes the trigger's `operator` spelling", () => {
    expect(
      toTriggerFilters([
        { path: "tier", op: "in", value: ["gold"] },
        { path: "ref", op: "exists" },
      ])
    ).toEqual([
      { path: "tier", operator: "in", value: ["gold"] },
      { path: "ref", operator: "exists" },
    ]);
  });
});
