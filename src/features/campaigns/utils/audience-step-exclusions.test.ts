import { describe, expect, it } from "vitest";

import { buildExclusions } from "./audience-step-exclusions";

const base = {
  estimateBreakdown: null,
  isWalletChannel: false,
  isPush: false,
  excludeInternal: false,
  sendToUnengaged: false,
};

describe("buildExclusions", () => {
  it("shows only the internal toggle before the first estimate resolves", () => {
    expect(buildExclusions(base).map((r) => r.key)).toEqual(["internal"]);
  });

  it("shows hygiene rows only with a known count above zero", () => {
    const rows = buildExclusions({
      ...base,
      estimateBreakdown: {
        suppressed: 2,
        unsubscribed: 0,
        sunsetExcluded: 3,
      } as never,
    });
    expect(rows.map((r) => r.key)).toEqual([
      "suppressed",
      "internal",
      "sunset",
    ]);
  });

  it("reflects the internal flag and channel noun in the toggle", () => {
    const [row] = buildExclusions({
      ...base,
      isWalletChannel: true,
      excludeInternal: true,
    });
    expect(row.applied).toBe(true);
    expect(row.toggle).toBe(true);
    expect(row.label).toBe("Internal / team wallets");
    expect(row.hint).toContain("Withheld");
  });

  it("states the unengaged window, defaulting to 180 days", () => {
    const rows = buildExclusions({
      ...base,
      estimateBreakdown: { sunsetExcluded: 1 } as never,
    });
    const sunset = rows.find((r) => r.key === "sunset");
    expect(sunset?.applied).toBe(true);
    expect(sunset?.hint).toContain("180 days");
  });
});
