import { describe, expect, it } from "vitest";

describe("portfolioUsd / readOnchainFreshness", () => {
  it("reads the portfolio figure, never inventing one", async () => {
    const { portfolioUsd } = await import("@/audience/utils/onchain");
    expect(portfolioUsd({ onchain: { portfolioValueUsd: 12.5 } })).toBe(12.5);
    expect(portfolioUsd({ onchain: { portfolioValueUsd: null } })).toBeNull();
    expect(portfolioUsd({})).toBeNull();
  });

  it("reads as-of and partial from a list row or a profile summary", async () => {
    const { readOnchainFreshness } = await import("@/audience/utils/onchain");
    expect(
      readOnchainFreshness({
        onchain: { asOf: "2026-11-03T10:00:00.000Z", partial: true },
      })
    ).toEqual({ asOf: "2026-11-03T10:00:00.000Z", partial: true });
    expect(
      readOnchainFreshness({
        onchainSummary: { freshness: { asOf: null, partial: false } },
      })
    ).toEqual({ asOf: null, partial: false });
  });

  it("an older response without freshness is unknown, not complete", async () => {
    const { readOnchainFreshness } = await import("@/audience/utils/onchain");
    expect(readOnchainFreshness({ onchain: { portfolioValueUsd: 5 } })).toEqual(
      {
        asOf: null,
        partial: null,
      }
    );
    expect(
      readOnchainFreshness({ onchain: { asOf: "yesterday" } }).asOf
    ).toBeNull();
  });
});
