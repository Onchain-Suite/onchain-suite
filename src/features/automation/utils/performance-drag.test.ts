import { describe, expect, it } from "vitest";

import { dragShade, moveDrag } from "./performance-drag";

const data = [{ date: "d0" }, { date: "d1" }, { date: "d2" }];

describe("moveDrag", () => {
  it("ignores moves without a drag or to the same index", () => {
    expect(moveDrag(null, 1)).toBeNull();
    const d = { anchor: 0, current: 1 };
    expect(moveDrag(d, 1)).toBe(d);
  });
  it("updates current and keeps anchor", () => {
    expect(moveDrag({ anchor: 0, current: 0 }, 2)).toEqual({
      anchor: 0,
      current: 2,
    });
  });
});

describe("dragShade", () => {
  it("orders the ends either way and tolerates off-data indices", () => {
    expect(dragShade(data, { anchor: 2, current: 0 })).toEqual({
      first: "d0",
      last: "d2",
    });
    expect(dragShade(data, { anchor: 1, current: 9 })).toEqual({
      first: "d1",
      last: undefined,
    });
    expect(dragShade([], { anchor: 0, current: 0 })).toEqual({
      first: undefined,
      last: undefined,
    });
  });
});
