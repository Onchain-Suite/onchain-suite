import { describe, expect, it } from "vitest";

import { feeRateChipLabel } from "./fee-rate-label";

describe("feeRateChipLabel", () => {
  it("invites setting a rate when none is configured", () => {
    expect(feeRateChipLabel(undefined)).toBe("Set fee rate");
  });

  it("shows the percent for basis points", () => {
    expect(feeRateChipLabel(30)).toBe("Fee rate 0.3%");
    expect(feeRateChipLabel(10000)).toBe("Fee rate 100%");
  });

  it("keeps a real 0 as 0%, not as unset", () => {
    expect(feeRateChipLabel(0)).toBe("Fee rate 0%");
  });
});
