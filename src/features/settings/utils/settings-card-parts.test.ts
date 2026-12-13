import { describe, expect, it } from "vitest";

import {
  isNearUsageLimit,
  stepperStepState,
  usagePercent,
} from "./settings-card-parts";

describe("stepperStepState", () => {
  it("marks earlier steps done, the current one active, later ones upcoming", () => {
    expect(stepperStepState(0, 1)).toBe("done");
    expect(stepperStepState(1, 1)).toBe("active");
    expect(stepperStepState(2, 1)).toBe("upcoming");
  });

  it("has nothing done at step 0 and everything done past the end", () => {
    expect(stepperStepState(0, 0)).toBe("active");
    expect(stepperStepState(2, 3)).toBe("done");
  });

  it("treats a negative current as all upcoming", () => {
    expect(stepperStepState(0, -1)).toBe("upcoming");
  });
});

describe("usagePercent", () => {
  it("rounds to a whole percent", () => {
    expect(usagePercent(1, 3)).toBe(33);
    expect(usagePercent(2, 3)).toBe(67);
  });

  it("keeps a real 0 used as 0", () => {
    expect(usagePercent(0, 100)).toBe(0);
  });

  it("clamps overage to 100", () => {
    expect(usagePercent(150, 100)).toBe(100);
  });

  it("reads a zero, negative or NaN limit as 0 rather than NaN", () => {
    expect(usagePercent(5, 0)).toBe(0);
    expect(usagePercent(5, -10)).toBe(0);
    expect(usagePercent(5, Number.NaN)).toBe(0);
  });
});

describe("isNearUsageLimit", () => {
  it("flips at 90 percent", () => {
    expect(isNearUsageLimit(89)).toBe(false);
    expect(isNearUsageLimit(90)).toBe(true);
    expect(isNearUsageLimit(100)).toBe(true);
  });
});
