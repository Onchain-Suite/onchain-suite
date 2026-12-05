import { describe, expect, it } from "vitest";

import { formatShortDate, toHumanBytes } from "./format";

describe("toHumanBytes", () => {
  it("renders unknown and non-positive sizes as 0 B", () => {
    expect(toHumanBytes(0)).toBe("0 B");
    expect(toHumanBytes(-5)).toBe("0 B");
    expect(toHumanBytes(Number.NaN)).toBe("0 B");
  });

  it("scales units and keeps one decimal below 10", () => {
    expect(toHumanBytes(512)).toBe("512 B");
    expect(toHumanBytes(1536)).toBe("1.5 KB");
    expect(toHumanBytes(10 * 1024)).toBe("10 KB");
    expect(toHumanBytes(5 * 1024 * 1024)).toBe("5.0 MB");
  });
});

describe("formatShortDate", () => {
  it("returns the input when it is not a date", () => {
    expect(formatShortDate("not-a-date")).toBe("not-a-date");
  });

  it("formats a valid ISO date", () => {
    expect(formatShortDate("2026-01-02T03:04:00Z")).not.toBe(
      "2026-01-02T03:04:00Z"
    );
  });
});
