import { describe, expect, it } from "vitest";

import { formatProfileDate } from "./profile-dates";

describe("formatProfileDate", () => {
  it("returns null for missing values", () => {
    expect(formatProfileDate(undefined, "short")).toBeNull();
    expect(formatProfileDate(null, "long")).toBeNull();
    expect(formatProfileDate("", "long")).toBeNull();
  });

  it("returns null for a malformed date", () => {
    expect(formatProfileDate("not-a-date", "short")).toBeNull();
    expect(formatProfileDate("2026-13-45", "long")).toBeNull();
  });

  it("formats a valid ISO date with the requested month style", () => {
    const iso = "2026-07-15T12:00:00.000Z";
    expect(formatProfileDate(iso, "short")).toContain("2026");
    expect(formatProfileDate(iso, "long")).toContain("2026");
    expect(formatProfileDate(iso, "long")).not.toBe(
      formatProfileDate(iso, "short")
    );
  });
});
