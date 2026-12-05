import { describe, expect, it } from "vitest";

import { getSlideDir } from "./nav-slide";

describe("getSlideDir", () => {
  it("is 0 without a previous menu, a current menu, or a change", () => {
    expect(getSlideDir("platform", null)).toBe(0);
    expect(getSlideDir(null, "platform")).toBe(0);
    expect(getSlideDir("developers", "developers")).toBe(0);
  });
  it("slides right going platform to developers and left coming back", () => {
    expect(getSlideDir("developers", "platform")).toBe(1);
    expect(getSlideDir("platform", "developers")).toBe(-1);
  });
});
