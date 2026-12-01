import { describe, expect, it } from "vitest";

import {
  formatHealthFactorValue,
  healthFactorIsLow,
  healthFactorRank,
} from "./health-factor";

describe("formatHealthFactorValue", () => {
  it("reads the backend's points out of max", () => {
    expect(
      formatHealthFactorValue({ key: "email_engagement", points: 14, max: 40 })
    ).toBe("14 / 40");
  });

  it("says No data instead of undefined for a contact with no data", () => {
    expect(formatHealthFactorValue({ key: "email_engagement" })).toBe(
      "No data"
    );
    expect(formatHealthFactorValue({ key: "x", value: null })).toBe("No data");
    expect(formatHealthFactorValue({ key: "x", points: Number.NaN })).toBe(
      "No data"
    );
  });

  it("still reads the older value shape", () => {
    expect(formatHealthFactorValue({ key: "x", value: 3, weight: 1 })).toBe(
      "+3"
    );
    expect(formatHealthFactorValue({ key: "x", value: "high" })).toBe("high");
  });
});

describe("health factor ranking and tone", () => {
  it("ranks by max, then weight, never NaN", () => {
    expect(healthFactorRank({ key: "a", max: 50 })).toBe(50);
    expect(healthFactorRank({ key: "a", weight: -4 })).toBe(4);
    expect(healthFactorRank({ key: "a" })).toBe(0);
  });

  it("marks a signal that scored nothing as low", () => {
    expect(healthFactorIsLow({ key: "a", points: 0, max: 40 })).toBe(true);
    expect(healthFactorIsLow({ key: "a", points: 10, max: 40 })).toBe(false);
    expect(healthFactorIsLow({ key: "a" })).toBe(false);
  });
});
