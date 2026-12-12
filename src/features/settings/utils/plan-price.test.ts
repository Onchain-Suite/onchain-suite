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
    expect(out.priceLabel).toBe("$99.00 / mo");
    expect(out.billingCycleLabel).toBe("Monthly");
  });

  it("keeps a canonical $0 price, not the user-level one", () => {
    const out = planPrice({
      ...base,
      canonical: { key: "payg", label: "Pay as you go", monthlyPrice: 0 },
      overview: { price: "$49" },
    });
    expect(out.priceLabel).toBe("$0.00 / mo");
  });

  it("formats a $-prefixed overview price through the shared formatter", () => {
    expect(planPrice({ ...base, overview: { price: "$49" } }).priceLabel).toBe(
      "$49.00"
    );
    expect(
      planPrice({ ...base, overview: { price: "$1,299" } }).priceLabel
    ).toBe("$1,299.00");
  });

  it("keeps the interval a price string already carries", () => {
    expect(
      planPrice({ ...base, overview: { price: "$49 / mo" } }).priceLabel
    ).toBe("$49.00 / mo");
    expect(
      planPrice({ ...base, overview: { price: "$99 / month" } }).priceLabel
    ).toBe("$99.00 / mo");
    expect(
      planPrice({ ...base, overview: { price: "$990/yr" } }).priceLabel
    ).toBe("$990.00 / yr");
  });

  it("adds the dollar sign, and the interval only when the data has a cycle", () => {
    expect(planPrice({ ...base, overview: { price: "49" } }).priceLabel).toBe(
      "$49.00"
    );
    expect(
      planPrice({
        ...base,
        overview: { price: "49", billingCycle: "monthly" },
      }).priceLabel
    ).toBe("$49.00 / mo");
    expect(
      planPrice({
        ...base,
        overview: { price: "490", billingCycle: "Yearly" },
      }).priceLabel
    ).toBe("$490.00 / yr");
    expect(
      planPrice({
        ...base,
        overview: { price: "490", billingCycle: "annual" },
      }).priceLabel
    ).toBe("$490.00 / yr");
  });

  it("does not guess an interval for a cycle it does not recognise", () => {
    expect(
      planPrice({
        ...base,
        overview: { price: "49", billingCycle: "quarterly" },
      }).priceLabel
    ).toBe("$49.00");
  });

  it("keeps a real $0 raw price as $0", () => {
    expect(
      planPrice({
        ...base,
        overview: { price: "0", billingCycle: "monthly" },
      }).priceLabel
    ).toBe("$0.00 / mo");
  });

  it.each(["Contact us", "free", "$", "$abc", "$49 off", "49 USD", "1e3"])(
    "never prefixes or passes on a non-numeric price (%j): it is unknown",
    (raw) => {
      expect(
        planPrice({ ...base, overview: { price: raw } }).priceLabel
      ).toBeNull();
    }
  );

  it("reads a numeric price from the plan object, and the plan body", () => {
    expect(
      planPrice({ ...base, overview: { plan: { price: 20 } } }).priceLabel
    ).toBe("$20.00");
    expect(
      planPrice({
        ...base,
        overview: { plan: { price: 490, interval: "year" } },
      }).priceLabel
    ).toBe("$490.00 / yr");
    expect(
      planPrice({ ...base, planRoot: { plan: { price: "7" } } }).priceLabel
    ).toBe("$7.00");
    expect(
      planPrice({ ...base, planRoot: { currentPlan: { price: "8" } } })
        .priceLabel
    ).toBe("$8.00");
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
