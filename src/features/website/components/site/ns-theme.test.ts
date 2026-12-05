import { describe, expect, it } from "vitest";

import { nextThemeSetting, renderedScheme } from "./ns-theme";

describe("renderedScheme", () => {
  it("follows the system when no choice is stored", () => {
    expect(renderedScheme("system", true)).toBe("dark");
    expect(renderedScheme("system", false)).toBe("light");
    expect(renderedScheme(null, true)).toBe("dark");
  });

  it("keeps an explicit choice whatever the system says", () => {
    expect(renderedScheme("light", true)).toBe("light");
    expect(renderedScheme("dark", false)).toBe("dark");
  });
});

describe("nextThemeSetting", () => {
  it("stores the opposite of the system when leaving the system default", () => {
    expect(nextThemeSetting("system", false)).toEqual({
      setting: "dark",
      stored: "dark",
    });
    expect(nextThemeSetting("system", true)).toEqual({
      setting: "light",
      stored: "light",
    });
  });

  it("clears the stored value when the press lands back on the system scheme", () => {
    // Pinned dark on a light OS; pressing goes light = system, so follow it.
    expect(nextThemeSetting("dark", false)).toEqual({
      setting: "system",
      stored: null,
    });
  });

  it("flips what is on screen, even after the OS changed to match the stored choice", () => {
    // Stored dark, OS later switched to dark too: the choice was kept, and a
    // press now means "light", which differs from the system, so it's stored.
    expect(nextThemeSetting("dark", true)).toEqual({
      setting: "light",
      stored: "light",
    });
  });
});
