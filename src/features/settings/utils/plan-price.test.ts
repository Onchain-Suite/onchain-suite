import { describe, expect, it } from "vitest";

import { planPrice } from "./plan-price";

const none = { key: "", label: "", monthlyPrice: null };
const base = { overview: undefined, planRoot: undefined, canonical: none };

describe("planPrice", () => {
  it("is unknown when nothing is known", () => {
    expect(planPrice(base)).toEqual({
      priceLabel: null,
      billingCycleLabel: null,
      billingStatus: "",
    });
  });

  it("uses the canonical monthly price, and bills monthly", () => {
    const out = planPrice({
      ...base,
      canonical: { key: "g", label: "Growth", monthlyPrice: 99 },
      overview: { price: "$5", billingCycle: "yearly" },
    });
    expect(out.priceLabel).toBe("$99 / mo");
    expect(out.billingCycleLabel).toBe("Monthly");
  });

  it("keeps a canonical $0 price, not the user-level one", () => {
    const out = planPrice({
      ...base,
      canonical: { key: "payg", label: "Pay as you go", monthlyPrice: 0 },
      overview: { price: "$49" },
    });
    expect(out.priceLabel).toBe("$0 / mo");
  });

  it("uses a $-prefixed overview price as it is", () => {
    expect(
      planPrice({ ...base, overview: { price: "$49 / mo" } }).priceLabel
    ).toBe("$49 / mo");
  });

  it("adds the dollar sign and interval to a bare price", () => {
    expect(planPrice({ ...base, overview: { price: "49" } }).priceLabel).toBe(
      "$49 / mo"
    );
    expect(
      planPrice({
        ...base,
        overview: { price: "490", billingCycle: "Yearly" },
      }).priceLabel
    ).toBe("$490 / yr");
    expect(
      planPrice({
        ...base,
        overview: { price: "490", billingCycle: "annual" },
      }).priceLabel
    ).toBe("$490 / yr");
  });

  it("reads a numeric price from the plan object, and the plan body", () => {
    expect(
      planPrice({ ...base, overview: { plan: { price: 20 } } }).priceLabel
    ).toBe("$20 / mo");
    expect(
      planPrice({ ...base, planRoot: { plan: { price: "7" } } }).priceLabel
    ).toBe("$7 / mo");
    expect(
      planPrice({ ...base, planRoot: { currentPlan: { price: "8" } } })
        .priceLabel
    ).toBe("$8 / mo");
  });

  it("capitalises the user-level cycle, and reads status", () => {
    const out = planPrice({
      ...base,
      overview: { billingCycle: "monthly", status: "past_due" },
    });
    expect(out.billingCycleLabel).toBe("Monthly");
    expect(out.billingStatus).toBe("past_due");
  });

  it("reads the cycle and status off the plan object", () => {
    const out = planPrice({
      ...base,
      overview: { plan: { interval: "year", status: "active" } },
    });
    expect(out.billingCycleLabel).toBe("Year");
    expect(out.billingStatus).toBe("active");
  });

  it("ignores a non-numeric junk price", () => {
    expect(
      planPrice({ ...base, overview: { price: 5, plan: { price: {} } } })
        .priceLabel
    ).toBeNull();
  });
});
