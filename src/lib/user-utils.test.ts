import { describe, expect, it } from "vitest";

import { contrastWithWhite, getAvatarColor } from "./user-utils";

const parse = (hsl: string) =>
  (hsl.match(/[\d.]+/g) ?? []).map(Number) as [number, number, number];

describe("getAvatarColor", () => {
  it("is deterministic per id", () => {
    expect(getAvatarColor("user-1")).toBe(getAvatarColor("user-1"));
  });

  it("always gives white initials at least 4.5:1 contrast", () => {
    for (let i = 0; i < 2000; i++) {
      const [h, s, l] = parse(getAvatarColor(`user-${i}-${i * 7919}`));
      expect(contrastWithWhite(h, s, l)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("contrastWithWhite", () => {
  it("matches known values", () => {
    expect(contrastWithWhite(0, 0, 0)).toBeCloseTo(21, 0);
    expect(contrastWithWhite(0, 0, 100)).toBeCloseTo(1, 1);
  });
});
