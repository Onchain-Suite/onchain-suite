import { describe, expect, it } from "vitest";

import {
  asDisplayText,
  formatCompactNumber,
  formatNumericCell,
  formatPercentValue,
  formatUsdValue,
  shareAsPercent,
  shareScaleOf,
} from "./result-format";

describe("result-format", () => {
  it("keeps cents on USD at every size", () => {
    // The old view used 0 dp from $100 up: $1,234.56 read "$1,235".
    expect(formatUsdValue(1234.56)).toBe("$1,234.56");
    expect(formatUsdValue("99.5")).toBe("$99.50");
    expect(formatUsdValue(0.0001)).toBe("<$0.01");
    expect(formatUsdValue(null)).toBe("-");
  });

  it("decides a share column's scale once, not per value", () => {
    // Percent column with a small holder: 0.8 means 0.8%, not 80%.
    const percentCol = [45, 12.5, 0.8];
    const scale = shareScaleOf(percentCol);
    expect(scale).toBe("percent");
    expect(formatPercentValue(0.8, scale)).toBe("0.8%");

    const ratioCol = [0.45, 0.125, 0.008];
    expect(shareScaleOf(ratioCol)).toBe("ratio");
    expect(formatPercentValue(0.008, "ratio")).toBe("0.8%");
  });

  it("puts bar widths and the maximum on the same scale", () => {
    const ratioCol = [0.3, 0.15];
    const scale = shareScaleOf(ratioCol);
    const max = Math.max(...ratioCol.map((v) => shareAsPercent(v, scale)));
    expect((shareAsPercent(0.15, scale) / max) * 100).toBeCloseTo(50);
  });

  it("compacts large amounts and keeps dust visible", () => {
    expect(formatCompactNumber(1_332_204_369_811_403)).toBe("1332.2T");
    expect(formatCompactNumber(0.00000001)).toBe("<0.000001");
    expect(formatCompactNumber(12.3456)).toBe("12.3456");
  });

  it("formats plain numbers with separators and visible dust", () => {
    expect(asDisplayText(1234567.891)).toBe("1,234,567.89");
    expect(asDisplayText(1e-9)).toBe("<0.000001");
    expect(asDisplayText(null)).toBe("-");
  });

  it("formats numeric table cells by column unit, ids verbatim", () => {
    expect(formatNumericCell("portfolio_value_usd", 1234.5)).toBe("$1,234.50");
    expect(formatNumericCell("tx_count", "12345")).toBe("12,345");
    expect(formatNumericCell("chain_id", 8453)).toBe("8453");
    expect(formatNumericCell("balance_formatted", "0.0000000001")).toBe(
      "<0.000001"
    );
    expect(formatNumericCell("wallet", "0xabc")).toBeNull();
  });
});

describe("formatNumericCell: token balances and windowed columns (map D19)", () => {
  it("scales a raw balance by the row's decimals", async () => {
    const { formatNumericCell } = await import("./result-format");
    expect(
      formatNumericCell("balance", "1500000", {
        balance: "1500000",
        decimals: 6,
      })
    ).toBe("1.5");
  });

  it("never scales a value that is already the formatted sibling", async () => {
    const { formatNumericCell } = await import("./result-format");
    expect(
      formatNumericCell("balance", "1.5", {
        balance: "1500000",
        balance_formatted: "1.5",
        decimals: 6,
      })
    ).toBe("1.5");
  });

  it("shows 90-day volume as USD and the 90-day transaction count as a count", async () => {
    const { formatNumericCell } = await import("./result-format");
    expect(formatNumericCell("volume_last_90d", 1234.5)).toBe("$1,234.50");
    expect(formatNumericCell("transaction_count_90d", 1234)).toBe("1,234");
  });
});
