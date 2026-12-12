import { describe, expect, it } from "vitest";

import { growHeight } from "./auto-grow";

describe("growHeight", () => {
  it("never goes below the minimum", () => {
    expect(growHeight(10, 76, 320)).toEqual({
      height: 76,
      overflowY: "hidden",
    });
  });
  it("tracks the content between the bounds", () => {
    expect(growHeight(200, 76, 320)).toEqual({
      height: 200,
      overflowY: "hidden",
    });
  });
  it("caps at the maximum and scrolls", () => {
    expect(growHeight(500, 76, 320)).toEqual({
      height: 320,
      overflowY: "auto",
    });
  });
  it("is exactly at the cap without scrolling", () => {
    expect(growHeight(320, 76, 320)).toEqual({
      height: 320,
      overflowY: "hidden",
    });
  });
  it("treats maxHeight 0 as uncapped", () => {
    expect(growHeight(5000, 76, 0)).toEqual({
      height: 5000,
      overflowY: "hidden",
    });
  });
  it("keeps a zero-height content at the minimum", () => {
    expect(growHeight(0, 40, 0)).toEqual({ height: 40, overflowY: "hidden" });
  });
});
