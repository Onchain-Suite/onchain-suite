import { describe, expect, it } from "vitest";

import { pricedRateUnit, usablePricedUsage } from "./priced-usage";
import type { PricedUsageResponse } from "@/billing/contracts";

const response = (over: Partial<PricedUsageResponse> = {}) =>
  ({
    organizationId: "o",
    plan: { key: "growth", label: "Growth" },
    period: "Dec 2026",
    lines: [],
    enrichment: {
      walletsEnriched: 0,
      estCreditsUsed: 0,
      estCostUsd: 0,
      note: "",
    },
    usageCostUsd: 0,
    planPriceUsd: 0,
    totalUsd: 0,
    ...over,
  }) as PricedUsageResponse;

describe("usablePricedUsage", () => {
  it("keeps a whole response, with zero totals and no lines", () => {
    const data = response();
    expect(usablePricedUsage(data)).toBe(data);
  });

  it("is undefined for no response", () => {
    expect(usablePricedUsage(undefined)).toBeUndefined();
    expect(usablePricedUsage(null)).toBeUndefined();
  });

  it("is undefined when the plan is missing", () => {
    const data = response({ plan: undefined as never });
    expect(usablePricedUsage(data)).toBeUndefined();
  });

  it("is undefined when lines is not an array", () => {
    expect(
      usablePricedUsage(response({ lines: null as never }))
    ).toBeUndefined();
    expect(usablePricedUsage(response({ lines: {} as never }))).toBeUndefined();
  });
});

describe("pricedRateUnit", () => {
  it("drops one trailing s", () => {
    expect(pricedRateUnit("emails")).toBe("email");
    expect(pricedRateUnit("credits")).toBe("credit");
  });

  it("leaves a singular or empty unit alone", () => {
    expect(pricedRateUnit("wallet")).toBe("wallet");
    expect(pricedRateUnit("")).toBe("");
  });

  it("drops only the last s", () => {
    expect(pricedRateUnit("pass")).toBe("pas");
    expect(pricedRateUnit("sss")).toBe("ss");
  });
});
