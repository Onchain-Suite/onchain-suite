import { describe, expect, it } from "vitest";

import type { LineQuote } from "../contracts";
import {
  clamp,
  headlinePriceText,
  initialSelection,
  isEmptySuiteList,
  nearCliffTier,
  parseVolumeInput,
  quoteHeadline,
  resolvePlan,
  sliderBounds,
  sliderPercent,
  usd,
} from "./plan-picker-state";

const quote = (over: Partial<LineQuote> = {}): LineQuote => ({
  line: "suite",
  plan: "growth",
  planLabel: "Growth",
  unitLabel: "contacts",
  units: 30_000,
  monthlyPrice: 100,
  annualPrice: 1000,
  ...over,
});

describe("plan picker state helpers", () => {
  it("formats dollars rounded", () => {
    expect(usd(1234.6)).toBe("$1,235");
    expect(clamp(5, 0, 3)).toBe(3);
  });

  it("pre-selects the line from the slug", () => {
    expect(initialSelection(" PAYG ")).toBe("payg");
    expect(initialSelection("Pay as you go")).toBe("payg");
    expect(initialSelection("send")).toBe("send");
    expect(initialSelection("growth")).toBe("suite");
    expect(initialSelection()).toBe("suite");
  });

  it("treats an empty Suite as pay-as-you-go", () => {
    expect(isEmptySuiteList("suite", 0)).toBe(true);
    expect(isEmptySuiteList("send", 0)).toBe(false);
    expect(resolvePlan("suite", true, undefined)).toBe("payg");
    expect(resolvePlan("payg", false, undefined)).toBe("payg");
    expect(resolvePlan("send", false, undefined)).toBe("send");
    expect(resolvePlan("suite", false, undefined)).toBe("launch");
    expect(resolvePlan("suite", false, quote())).toBe("growth");
  });

  it("warns within 15% under a boundary only", () => {
    const next = {
      plan: "pro",
      label: "Pro",
      units: 75_000,
      monthlyPrice: 700,
      stepUp: 50,
    };
    expect(nearCliffTier("suite", next, 64_000)).toBe(next);
    expect(nearCliffTier("suite", next, 63_000)).toBeNull();
    expect(nearCliffTier("suite", next, 75_000)).toBeNull();
    expect(nearCliffTier("send", next, 70_000)).toBeNull();
    expect(nearCliffTier("suite", null, 70_000)).toBeNull();
    expect(nearCliffTier("suite", { ...next, units: 0 }, 0)).toBeNull();
  });

  it("derives slider bounds and percent per line", () => {
    const suite = sliderBounds("suite");
    expect(suite).toMatchObject({ min: 0, max: 150_000, step: 500 });
    const send = sliderBounds("send");
    expect(send).toMatchObject({ max: 500_000, inputMax: 5_000_000 });
    expect(sliderPercent(75_000, suite)).toBe(50);
    expect(sliderPercent(9_999_999, suite)).toBe(100);
  });

  it("parses typed volume into range", () => {
    const suite = sliderBounds("suite");
    expect(parseVolumeInput("abc", suite)).toBe(0);
    expect(parseVolumeInput("12.6", suite)).toBe(13);
    expect(parseVolumeInput("999999", suite)).toBe(150_000);
    expect(parseVolumeInput("999999", sliderBounds("send"))).toBe(999_999);
  });

  it("headline prefers the seat-inclusive total", () => {
    expect(quoteHeadline(undefined)).toEqual({ monthly: null, annual: null });
    expect(quoteHeadline(quote())).toEqual({ monthly: 100, annual: 1000 });
    expect(
      quoteHeadline(quote({ totalMonthlyPrice: 130, totalAnnualPrice: 1300 }))
    ).toEqual({ monthly: 130, annual: 1300 });
    expect(headlinePriceText(true, 5)).toBe("Free");
    expect(headlinePriceText(false, null)).toBe("…");
    expect(headlinePriceText(false, 130)).toBe("$130");
  });
});

describe("unknown prices", () => {
  it("usd shows - for unknown or malformed, $0 for a real 0", () => {
    expect(usd(null)).toBe("-");
    expect(usd(undefined)).toBe("-");
    expect(usd(NaN)).toBe("-");
    expect(usd("abc")).toBe("-");
    expect(usd(0)).toBe("$0");
    expect(usd(39)).toBe("$39");
    expect(usd(1622)).toBe("$1,622");
  });

  it("headline is - when the quote failed, ellipsis while loading", () => {
    expect(headlinePriceText(false, null, true)).toBe("-");
    expect(headlinePriceText(false, null, false)).toBe("…");
    expect(headlinePriceText(false, 0, false)).toBe("$0");
    expect(headlinePriceText(true, null, true)).toBe("Free");
  });

  it("headline is unknown when seats are added but no total came back", () => {
    const quote = {
      line: "suite",
      plan: "launch",
      planLabel: "Launch",
      unitLabel: "contacts",
      units: 5000,
      monthlyPrice: 65,
      annualPrice: 780,
      extraSeats: 2,
    } as const;
    expect(quoteHeadline(quote)).toEqual({ monthly: null, annual: null });
    expect(quoteHeadline({ ...quote, extraSeats: 0 }).monthly).toBe(65);
  });

  it("a next tier with unknown units never triggers the cliff warning", () => {
    const tier = {
      plan: "g",
      label: "G",
      units: null,
      monthlyPrice: null,
      stepUp: null,
    };
    expect(nearCliffTier("suite", tier, 24_000)).toBeNull();
  });
});
