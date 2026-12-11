import { describe, expect, it } from "vitest";

import { usageLabel } from "./usage-label";

describe("usageLabel", () => {
  it("says how much of the plan is used", () => {
    expect(usageLabel({ used: 0, limit: 1 })).toBe(
      "0 of 1 custom dashboard used"
    );
    expect(usageLabel({ used: 2, limit: 5 })).toBe(
      "2 of 5 custom dashboards used"
    );
  });

  it("only counts on an unlimited plan", () => {
    expect(usageLabel({ used: 1, limit: -1 })).toBe("1 custom dashboard");
    expect(usageLabel({ used: 3, limit: -1 })).toBe("3 custom dashboards");
  });

  it("says it plainly when more are saved than the plan allows", () => {
    expect(usageLabel({ used: 2, limit: 1 })).toBe(
      "2 custom dashboards, your plan includes 1"
    );
  });
});
