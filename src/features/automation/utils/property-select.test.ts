import { describe, expect, it } from "vitest";

import {
  initialActiveIndex,
  navigatedIndex,
  optionKey,
} from "./property-select";

const OPTS = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
  { value: "", label: "None" },
];

describe("initialActiveIndex", () => {
  it("finds the selected option, including index 0", () => {
    expect(initialActiveIndex(OPTS, "b")).toBe(1);
    expect(initialActiveIndex(OPTS, "a")).toBe(0);
  });
  it("falls back to the first option for an unknown value or no options", () => {
    expect(initialActiveIndex(OPTS, "zzz")).toBe(0);
    expect(initialActiveIndex([], "a")).toBe(0);
  });
});

describe("navigatedIndex", () => {
  it("moves down and up within bounds", () => {
    expect(navigatedIndex("ArrowDown", 0, 3)).toBe(1);
    expect(navigatedIndex("ArrowDown", 2, 3)).toBe(2);
    expect(navigatedIndex("ArrowUp", 1, 3)).toBe(0);
    expect(navigatedIndex("ArrowUp", 0, 3)).toBe(0);
  });
  it("jumps with Home and End", () => {
    expect(navigatedIndex("Home", 2, 3)).toBe(0);
    expect(navigatedIndex("End", 0, 3)).toBe(2);
  });
  it("returns null for other keys", () => {
    expect(navigatedIndex("a", 0, 3)).toBeNull();
    expect(navigatedIndex("Enter", 0, 3)).toBeNull();
  });
  it("handles an empty list", () => {
    expect(navigatedIndex("ArrowDown", -1, 0)).toBe(-1);
    expect(navigatedIndex("End", 0, 0)).toBe(-1);
  });
});

describe("optionKey", () => {
  it("uses the label when the value is empty", () => {
    expect(optionKey(OPTS[2])).toBe("None");
    expect(optionKey(OPTS[0])).toBe("a");
  });
});
