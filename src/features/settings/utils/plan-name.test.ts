import { describe, expect, it } from "vitest";

import {
  canonicalPlan,
  displayPlanName,
  isBillingUnavailable,
  overviewNamesPlan,
  pickString,
  resolvePlanKey,
  resolvePlanName,
} from "./plan-name";

const none = { key: "", label: "", monthlyPrice: null };
const base = {
  overview: undefined,
  planRoot: undefined,
  canonical: none,
  freeFallback: false,
  loading: false,
};

describe("pickString", () => {
  it("is the first non-blank string, trimmed", () => {
    expect(pickString(undefined, "  ", 5, " pro ", "x")).toBe("pro");
  });

  it("is empty when there is none", () => {
    expect(pickString()).toBe("");
    expect(pickString(null, {}, [], 0, "   ")).toBe("");
  });
});

describe("displayPlanName", () => {
  it("maps catalog slugs, however they are spelled", () => {
    expect(displayPlanName("payg")).toBe("Pay as you go");
    expect(displayPlanName("Pay-As-You-Go")).toBe("Pay as you go");
    expect(displayPlanName("pro plus")).toBe("Pro Plus (legacy)");
  });

  it("capitalises a name it does not know", () => {
    expect(displayPlanName(" enterprise ")).toBe("Enterprise");
    expect(displayPlanName("")).toBe("");
  });
});

describe("overviewNamesPlan", () => {
  it("is true for a string plan or an object name", () => {
    expect(overviewNamesPlan({ plan: "pro" })).toBe(true);
    expect(overviewNamesPlan({ plan: { name: "Pro" } })).toBe(true);
  });

  it("is false when no name is there (a slug alone does not count)", () => {
    for (const bad of [
      undefined,
      null,
      "x",
      [],
      {},
      { plan: "  " },
      { plan: { slug: "pro" } },
      { plan: { name: "" } },
    ]) {
      expect(overviewNamesPlan(bad)).toBe(false);
    }
  });
});

describe("canonicalPlan", () => {
  it("reads key, label and price", () => {
    expect(
      canonicalPlan({ key: "growth", label: "Growth", monthlyPrice: 99 })
    ).toEqual({ key: "growth", label: "Growth", monthlyPrice: 99 });
  });

  it("derives the label from the key", () => {
    expect(canonicalPlan({ key: "payg" }).label).toBe("Pay as you go");
  });

  it("keeps a $0 base price as 0", () => {
    expect(canonicalPlan({ key: "payg", monthlyPrice: 0 }).monthlyPrice).toBe(
      0
    );
  });

  it("leaves a missing or unusable price unknown, not 0", () => {
    for (const price of [undefined, null, "9", NaN, Infinity]) {
      expect(
        canonicalPlan({ key: "k", monthlyPrice: price }).monthlyPrice
      ).toBeNull();
    }
  });

  it("is empty for anything that is not an object", () => {
    for (const bad of [undefined, null, "x", 3, []]) {
      expect(canonicalPlan(bad)).toEqual(none);
    }
  });
});

describe("resolvePlanName", () => {
  it("prefers the canonical label", () => {
    expect(
      resolvePlanName({
        ...base,
        canonical: { key: "g", label: "Growth", monthlyPrice: null },
        overview: { plan: "pro" },
      })
    ).toBe("Growth");
  });

  it("reads the overview, then the plan body", () => {
    expect(resolvePlanName({ ...base, overview: { plan: "pro" } })).toBe("Pro");
    expect(
      resolvePlanName({ ...base, overview: { plan: { slug: "launch" } } })
    ).toBe("Launch");
    expect(
      resolvePlanName({
        ...base,
        planRoot: { currentPlan: { name: "growth" } },
      })
    ).toBe("Growth");
    expect(resolvePlanName({ ...base, planRoot: { slug: "pro" } })).toBe("Pro");
  });

  it("is the legacy free tier when billing is unavailable", () => {
    expect(resolvePlanName({ ...base, freeFallback: true })).toBe(
      "Free (legacy)"
    );
  });

  it("is an ellipsis while loading", () => {
    expect(resolvePlanName({ ...base, loading: true })).toBe("…");
  });

  it("is unknown (null), never a plan, when nothing names it", () => {
    expect(resolvePlanName(base)).toBeNull();
    expect(
      resolvePlanName({ ...base, overview: "junk", planRoot: [] })
    ).toBeNull();
  });
});

describe("resolvePlanKey", () => {
  it("prefers the canonical key", () => {
    expect(
      resolvePlanKey({
        ...base,
        canonical: { key: "payg", label: "Pay as you go", monthlyPrice: 0 },
        overview: { plan: "pro" },
      })
    ).toBe("payg");
  });

  it("reads the same sources as the name, as written", () => {
    expect(resolvePlanKey({ ...base, overview: { plan: "pro" } })).toBe("pro");
    expect(
      resolvePlanKey({ ...base, planRoot: { currentPlan: { slug: "launch" } } })
    ).toBe("launch");
  });

  it("is the free tier when billing is unavailable", () => {
    expect(resolvePlanKey({ ...base, freeFallback: true })).toBe("free");
  });

  it("is empty when nothing names the plan, or while it loads", () => {
    expect(resolvePlanKey(base)).toBe("");
    expect(resolvePlanKey({ ...base, loading: true })).toBe("");
  });
});

describe("isBillingUnavailable", () => {
  it("matches the backend's message, ignoring case", () => {
    expect(isBillingUnavailable(new Error("Billing is not available"))).toBe(
      true
    );
  });

  it("is false for other errors and non-errors", () => {
    expect(isBillingUnavailable(new Error("boom"))).toBe(false);
    expect(isBillingUnavailable("billing is not available")).toBe(false);
    expect(isBillingUnavailable(null)).toBe(false);
    expect(isBillingUnavailable(undefined)).toBe(false);
  });
});
