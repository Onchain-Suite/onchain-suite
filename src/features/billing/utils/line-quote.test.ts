import { describe, expect, it } from "vitest";

import { normalizeLineQuote } from "./line-quote";

describe("normalizeLineQuote", () => {
  it("returns null (unknown) when there is no usable price", () => {
    for (const payload of [
      null,
      {},
      { monthlyPrice: "n/a" },
      { monthlyPrice: NaN },
      { monthlyPrice: null },
      { monthlyPrice: -5 },
      { data: { monthlyPrice: "" } },
    ]) {
      expect(normalizeLineQuote(payload, "suite", 5000)).toBeNull();
    }
  });

  it("keeps a real 0 price", () => {
    const q = normalizeLineQuote({ monthlyPrice: 0 }, "suite", 5000);
    expect(q?.monthlyPrice).toBe(0);
    expect(q?.totalMonthlyPrice).toBe(0);
  });

  it("reads numeric strings from the backend", () => {
    const q = normalizeLineQuote({ monthlyPrice: "65" }, "suite", 5000);
    expect(q?.monthlyPrice).toBe(65);
    expect(q?.annualPrice).toBe(780);
  });

  it("leaves missing next-tier fields unknown, not 0", () => {
    const q = normalizeLineQuote(
      { monthlyPrice: 65, nextTier: { plan: "growth", label: "Growth" } },
      "suite",
      5000
    );
    expect(q?.nextTier).toEqual({
      plan: "growth",
      label: "Growth",
      units: null,
      monthlyPrice: null,
      stepUp: null,
    });
  });

  it("keeps a real 0 stepUp and rejects a malformed one", () => {
    const real = normalizeLineQuote(
      { monthlyPrice: 65, nextTier: { stepUp: 0, contacts: 25000 } },
      "suite",
      5000
    );
    expect(real?.nextTier?.stepUp).toBe(0);
    const bad = normalizeLineQuote(
      { monthlyPrice: 65, nextTier: { stepUp: "lots", monthlyPrice: null } },
      "suite",
      5000
    );
    expect(bad?.nextTier?.stepUp).toBeNull();
    expect(bad?.nextTier?.monthlyPrice).toBeNull();
  });

  it("does not guess seat prices the backend omitted", () => {
    const q = normalizeLineQuote({ monthlyPrice: 65 }, "suite", 5000, 3);
    expect(q?.seatMonthlyPrice).toBeUndefined();
    expect(q?.totalMonthlyPrice).toBeUndefined();
  });

  it("is zero for seats only when none were requested", () => {
    const q = normalizeLineQuote({ monthlyPrice: 65 }, "suite", 5000, 0);
    expect(q?.seatMonthlyPrice).toBe(0);
    expect(q?.totalMonthlyPrice).toBe(65);
  });

  it("uses the backend's seat total when present", () => {
    const q = normalizeLineQuote(
      {
        monthlyPrice: 65,
        extraSeats: 2,
        seatMonthlyPrice: 20,
        totalMonthlyPrice: 85,
      },
      "suite",
      5000,
      2
    );
    expect(q?.totalMonthlyPrice).toBe(85);
  });
});
