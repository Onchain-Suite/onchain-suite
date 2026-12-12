import { describe, expect, it } from "vitest";

import { badgeFor, nameWidthCh } from "./builder-bar";

describe("badgeFor", () => {
  it("maps live and paused", () => {
    expect(badgeFor("active").text).toBe("Live");
    expect(badgeFor("paused").text).toBe("Paused");
  });
  it("falls back to draft for anything else, including prototype keys", () => {
    expect(badgeFor("draft").text).toBe("Draft");
    expect(badgeFor("").text).toBe("Draft");
    expect(badgeFor("toString").text).toBe("Draft");
  });
});

describe("nameWidthCh", () => {
  it("has a floor for empty and short names", () => {
    expect(nameWidthCh("")).toBe(12);
    expect(nameWidthCh("abc")).toBe(12);
  });
  it("grows with the text", () => {
    expect(nameWidthCh("a".repeat(20))).toBe(22);
  });
  it("is capped for long names", () => {
    expect(nameWidthCh("a".repeat(100))).toBe(34);
    expect(nameWidthCh("a".repeat(32))).toBe(34);
  });
});
