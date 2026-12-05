import { describe, expect, it } from "vitest";

import { computeFallbackContactPricing } from "./contact-pricing";

describe("computeFallbackContactPricing", () => {
  it("reproduces each tier's shelf price at its reference contact count", () => {
    expect(computeFallbackContactPricing(2_500).quote.monthlyPrice).toBe(39);
    expect(computeFallbackContactPricing(25_000).quote.monthlyPrice).toBe(349);
    expect(computeFallbackContactPricing(75_000).quote.monthlyPrice).toBe(
      1_622
    );
  });

  it("keeps entitlements on the lower tier between anchors", () => {
    expect(computeFallbackContactPricing(11_000).quote.plan).toBe("launch");
  });
});
