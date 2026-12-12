import { describe, expect, it } from "vitest";

import { areaLabel, initials, resolveAuditView, timeAgo } from "./audit-format";

const NOW = Date.parse("2026-12-12T12:00:00Z");
const ago = (ms: number) => new Date(NOW - ms).toISOString();
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe("timeAgo", () => {
  it("is empty for an invalid timestamp", () => {
    expect(timeAgo("", NOW)).toBe("");
    expect(timeAgo("not a date", NOW)).toBe("");
  });

  it("treats the future and the last minute as just now", () => {
    expect(timeAgo(ago(-5 * MIN), NOW)).toBe("just now");
    expect(timeAgo(ago(59_000), NOW)).toBe("just now");
  });

  it("steps through minutes, hours and days", () => {
    expect(timeAgo(ago(5 * MIN), NOW)).toBe("5m ago");
    expect(timeAgo(ago(3 * HOUR), NOW)).toBe("3h ago");
    expect(timeAgo(ago(2 * DAY), NOW)).toBe("2d ago");
  });

  it("switches to a calendar date after 30 days", () => {
    expect(timeAgo(ago(29 * DAY), NOW)).toBe("29d ago");
    expect(timeAgo(ago(60 * DAY), NOW)).toMatch(/2026/);
  });
});

describe("initials", () => {
  it("takes up to two uppercase initials", () => {
    expect(initials("ada lovelace")).toBe("AL");
    expect(initials("Grace Brewster Hopper")).toBe("GB");
    expect(initials("  solo ")).toBe("S");
  });

  it("is a question mark for a blank label", () => {
    expect(initials("")).toBe("?");
    expect(initials("   ")).toBe("?");
  });
});

describe("areaLabel", () => {
  it("names known areas and passes unknown ones through", () => {
    expect(areaLabel("access")).toBe("Team and access");
    expect(areaLabel("automation")).toBe("Loops");
    expect(areaLabel("mystery")).toBe("mystery");
    expect(areaLabel("")).toBe("");
  });
});

describe("resolveAuditView", () => {
  it("loading wins, then error, then empty, then the list", () => {
    expect(resolveAuditView(true, true, 5)).toBe("loading");
    expect(resolveAuditView(false, true, 5)).toBe("error");
    expect(resolveAuditView(false, false, 0)).toBe("empty");
    expect(resolveAuditView(false, false, 1)).toBe("list");
  });
});
