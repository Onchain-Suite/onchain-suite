import { describe, expect, it } from "vitest";

import {
  fmtCount,
  fmtDeltaPts,
  fmtPct,
  fmtWhen,
  isNum,
  relTime,
} from "./campaign-detail-format";

describe("campaign detail formatters", () => {
  it("renders unknown numbers as a dash, never zero", () => {
    expect(fmtCount(undefined)).toBe("-");
    expect(fmtCount(Number.NaN)).toBe("-");
    expect(fmtPct(undefined)).toBe("-");
    expect(fmtCount(0)).toBe("0");
    expect(fmtPct(0)).toBe("0.0%");
    expect(fmtCount(1234)).toBe("1,234");
    expect(fmtPct(12.345)).toBe("12.3%");
    expect(isNum(Infinity)).toBe(false);
  });

  it("formats dates and falls back to a dash", () => {
    expect(fmtWhen(undefined)).toBe("-");
    expect(fmtWhen("nope")).toBe("-");
    expect(fmtWhen(new Date(2026, 0, 5, 14, 30))).toMatch(/Jan 5/);
  });

  it("describes relative time", () => {
    const now = new Date("2026-01-01T12:00:00Z").getTime();
    const ago = (ms: number) => new Date(now - ms).toISOString();
    expect(relTime(undefined, now)).toBe("");
    expect(relTime(ago(10_000), now)).toBe("just now");
    expect(relTime(ago(5 * 60_000), now)).toBe("5 min ago");
    expect(relTime(ago(3 * 3_600_000), now)).toBe("3h ago");
    expect(relTime(ago(2 * 86_400_000), now)).toBe("2d ago");
  });

  it("signs deltas", () => {
    expect(fmtDeltaPts(6.44)).toBe("+6.4pt");
    expect(fmtDeltaPts(-2)).toBe("-2.0pt");
    expect(fmtDeltaPts(0)).toBe("+0.0pt");
  });
});
