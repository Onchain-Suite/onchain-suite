import { describe, expect, it } from "vitest";

import {
  engagementDenominator,
  engagementRates,
  pooledEngagementRates,
} from "./report-rates";

describe("engagementRates", () => {
  it("never reads over 100% when opens outrun delivery receipts", () => {
    const rates = engagementRates({ delivered: 8, opened: 9, clicked: 2 });
    expect(rates.openRate).toBe(100);
    expect(rates.clickRate).toBeCloseTo((2 / 9) * 100);
  });

  it("uses clicks as the floor when they exceed both", () => {
    expect(engagementDenominator({ delivered: 1, opened: 2, clicked: 5 })).toBe(
      5
    );
  });

  it("is opened / delivered when receipts are complete", () => {
    expect(
      engagementRates({ delivered: 200, opened: 50, clicked: 10 })
    ).toEqual({ openRate: 25, clickRate: 5 });
  });

  it("is null, not 0%, when nothing arrived", () => {
    expect(engagementRates({ delivered: 0, opened: 0, clicked: 0 })).toEqual({
      openRate: null,
      clickRate: null,
    });
  });
});

describe("pooledEngagementRates", () => {
  it("pools counts instead of summing percentages", () => {
    const rates = pooledEngagementRates([
      { delivered: 10, opened: 8, clicked: 1 },
      { delivered: 10, opened: 9, clicked: 3 },
    ]);
    // Summing the two rates would read 170%.
    expect(rates.openRate).toBe(85);
    expect(rates.clickRate).toBe(20);
  });

  it("uses each row's own denominator", () => {
    const rates = pooledEngagementRates([
      { delivered: 0, opened: 4, clicked: 0 },
      { delivered: 10, opened: 1, clicked: 0 },
    ]);
    // 5 / (4 + 10), not 5 / max(10, 5, 0).
    expect(rates.openRate).toBeCloseTo((5 / 14) * 100);
  });

  it("stays within 0-100% on any mix of rows", () => {
    const rows = Array.from({ length: 50 }, (_, i) => ({
      delivered: (i * 7) % 13,
      opened: (i * 5) % 11,
      clicked: (i * 3) % 7,
    }));
    const { openRate, clickRate } = pooledEngagementRates(rows);
    for (const rate of [openRate, clickRate]) {
      expect(rate).not.toBeNull();
      expect(rate as number).toBeGreaterThanOrEqual(0);
      expect(rate as number).toBeLessThanOrEqual(100);
    }
  });

  it("is null for an empty report", () => {
    expect(pooledEngagementRates([])).toEqual({
      openRate: null,
      clickRate: null,
    });
  });
});
