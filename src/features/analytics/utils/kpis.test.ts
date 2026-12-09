import { describe, expect, it } from "vitest";

import type { OrgAnalyticsOverview } from "../contracts";
import { headlineKpis, perConversion } from "./kpis";

const v = (
  value: number | null,
  previous: number | null,
  changePct: number | null
) => ({
  value,
  previous,
  changePct,
});

const kpis: OrgAnalyticsOverview["kpis"] = {
  walletsReached: v(1200, 1000, 20),
  emailOpenRate: v(42.5, 40, null),
  pushViewRate: v(null, null, null),
  activeWallets: v(0, 0, null),
  onChainConversions: v(null, null, null),
};

describe("headlineKpis", () => {
  it("formats each figure in the strip's order, with its change", () => {
    const items = headlineKpis(kpis, 3400);
    expect(items.map((k) => [k.label, k.value])).toEqual([
      ["Wallets reached", "1,200"],
      ["Messages sent", "3,400"],
      ["Email open rate", "42.5%"],
      ["Push view rate", null],
      ["Active wallets", "0"],
      ["On-chain conversions", null],
    ]);
    expect(items[0]?.delta).toEqual({ text: "+20.0%", tone: "up" });
    expect(items[2]?.delta).toEqual({ text: "+2.5pt", tone: "up" });
    expect(items[1]?.delta).toBeNull();
  });

  it("leaves everything unmeasured before the data arrives", () => {
    expect(
      headlineKpis(undefined, undefined).every((k) => k.value === null)
    ).toBe(true);
  });
});

describe("perConversion", () => {
  it("divides to one decimal, and is unknown for a missing value or zero", () => {
    expect(perConversion(100, 3)).toBe(33.3);
    expect(perConversion(null, 3)).toBeNull();
    expect(perConversion(100, 0)).toBeNull();
  });
});
