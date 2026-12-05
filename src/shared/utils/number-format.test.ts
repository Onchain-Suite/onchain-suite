import { describe, expect, it } from "vitest";

import {
  formatByKind,
  formatCount,
  formatNumber,
  formatPercent,
  formatRatioAsPercent,
  formatTokenAmount,
  formatUsd,
  MISSING,
  numberKindForColumn,
  parseDisplayNumber,
  scaleTokenBalance,
} from "./number-format";

const HOSTILE = [null, undefined, NaN, Infinity, -Infinity, "", "abc", {}];

describe("number-format policy", () => {
  it.each(HOSTILE)("renders %p as missing, never 0", (v) => {
    expect(formatUsd(v)).toBe(MISSING);
    expect(formatPercent(v)).toBe(MISSING);
    expect(formatRatioAsPercent(v)).toBe(MISSING);
    expect(formatCount(v)).toBe(MISSING);
    expect(formatTokenAmount(v)).toBe(MISSING);
    expect(formatNumber(v)).toBe(MISSING);
  });

  describe("USD", () => {
    it("uses 2 dp with separators", () => {
      expect(formatUsd(1234.5)).toBe("$1,234.50");
      expect(formatUsd(0)).toBe("$0.00");
      expect(formatUsd("12.345")).toBe("$12.35");
    });
    it("never prints -$0.00 for -0", () => {
      expect(formatUsd(-0)).toBe("$0.00");
    });
    it("shows a real sub-cent amount as <$0.01", () => {
      expect(formatUsd(0.0001)).toBe("<$0.01");
      expect(formatUsd(-0.0001)).toBe("-<$0.01");
    });
    it("compacts only when asked", () => {
      expect(formatUsd(1_234_567)).toBe("$1,234,567.00");
      expect(formatUsd(1_234_567, { compact: true })).toBe("$1.2M");
      expect(formatUsd(999.99, { compact: true })).toBe("$999.99");
    });
    it("handles very large values", () => {
      expect(formatUsd(1e15, { compact: true })).toBe("$1000T");
      expect(formatUsd(Number.MAX_VALUE)).toMatch(/^\$[\d,]+\.00$/);
    });
  });

  describe("percent", () => {
    it("uses 1 dp", () => {
      expect(formatPercent(12.345)).toBe("12.3%");
      expect(formatPercent(100)).toBe("100.0%");
      expect(formatPercent(0)).toBe("0.0%");
      expect(formatPercent(-0)).toBe("0.0%");
    });
    it("shows a tiny real share as <0.1%", () => {
      expect(formatPercent(0.01)).toBe("<0.1%");
    });
    it("converts a ratio", () => {
      expect(formatRatioAsPercent(0.125)).toBe("12.5%");
      expect(formatRatioAsPercent(1)).toBe("100.0%");
    });
  });

  describe("counts", () => {
    it("are whole with separators", () => {
      expect(formatCount(12345)).toBe("12,345");
      expect(formatCount(2.6)).toBe("3");
      expect(formatCount(-0)).toBe("0");
      expect(formatCount(123456, { compact: true })).toBe("123.5K");
      expect(formatCount(9999, { compact: true })).toBe("9,999");
    });
  });

  describe("token amounts", () => {
    it("pick digits by size", () => {
      expect(formatTokenAmount(1234.5678)).toBe("1,234.57");
      expect(formatTokenAmount(1.23456789)).toBe("1.2346");
      expect(formatTokenAmount(0.000123456)).toBe("0.0001235");
      expect(formatTokenAmount("2.5")).toBe("2.5");
    });
    it("never show real dust as 0", () => {
      expect(formatTokenAmount(1e-12)).toBe("<0.000001");
      expect(formatTokenAmount(-1e-12)).toBe("-<0.000001");
      expect(formatTokenAmount(0)).toBe("0");
      expect(formatTokenAmount(-0)).toBe("0");
    });
    it("keep very large balances readable", () => {
      expect(formatTokenAmount(1.5e12)).toBe("1,500,000,000,000");
    });
  });

  describe("generic numbers", () => {
    it("format fractions and tiny values", () => {
      expect(formatNumber(0.1 + 0.2)).toBe("0.3");
      expect(formatNumber(0.001)).toBe("<0.01");
      expect(formatNumber(1500, { compact: true })).toBe("1.5K");
      expect(formatNumber(42)).toBe("42");
    });
  });

  describe("column kinds", () => {
    it.each([
      ["portfolio_value_usd", "usd"],
      ["volume_usd", "usd"],
      ["revenue", "usd"],
      ["ltv", "usd"],
      ["open_pct", "percent"],
      ["tx_count", "count"],
      ["holders", "count"],
      ["balance_formatted", "token"],
      ["balance", "token"],
      ["open_rate", "number"],
      ["score", "number"],
      ["chain_id", "raw"],
      ["block_number", "raw"],
      ["contract_decimals", "raw"],
      // A window suffix names the period, not the unit (map D19).
      ["volume_last_90d", "usd"],
      ["transaction_count_90d", "count"],
      ["active_days_30d", "number"],
    ])("%s is %s", (column, kind) => {
      expect(numberKindForColumn(column)).toBe(kind);
    });

    it("dispatches by kind", () => {
      expect(formatByKind(1234.5, "usd")).toBe("$1,234.50");
      expect(formatByKind(12.34, "percent")).toBe("12.3%");
      expect(formatByKind(1e-9, "token")).toBe("<0.000001");
      expect(formatByKind(8453, "raw")).toBe("8453");
    });
  });

  describe("scaleTokenBalance (map D19)", () => {
    it("scales base units by decimals, decimal or hex", () => {
      expect(scaleTokenBalance("1500000", 6)).toBe(1.5);
      expect(scaleTokenBalance("1000000000000000000", 18)).toBe(1);
      expect(scaleTokenBalance("0x0de0b6b3a7640000", 18)).toBe(1);
      expect(scaleTokenBalance(42, 0)).toBe(42);
    });

    it("keeps digits an 18-decimal balance would lose as a float", () => {
      // A Number cannot hold 21 digits; the scale is exact up to the last
      // digit a double keeps, rather than dividing a rounded float.
      expect(scaleTokenBalance("123456789012345678901", 18)).toBe(
        Number("123.456789012345678901")
      );
    });

    it("declines rather than guesses on junk", () => {
      expect(scaleTokenBalance("1.5", 6)).toBeNull();
      expect(scaleTokenBalance("abc", 6)).toBeNull();
      expect(scaleTokenBalance("100", -1)).toBeNull();
      expect(scaleTokenBalance("100", 1.5)).toBeNull();
      expect(scaleTokenBalance(1e300, 18)).toBeNull();
    });

    it("property: scaling by d then multiplying by 10^d gives the units back (within float precision)", () => {
      let seed = 19;
      const r = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
      for (let i = 0; i < 500; i++) {
        const units = Math.floor(r() * 1e12);
        const d = Math.floor(r() * 12);
        const scaled = scaleTokenBalance(String(units), d) as number;
        expect(scaled * 10 ** d).toBeCloseTo(units, -1);
        expect(scaled).toBeGreaterThanOrEqual(0);
      }
    });
  });
});

describe("parseDisplayNumber", () => {
  it.each([
    ["42", 42],
    [" 1,234.5 ", 1234.5],
    ["-7", -7],
    ["$1,234.56", 1234.56],
    ["-$5", -5],
    ["12.5%", 12.5],
    ["$1.2K", 1200],
    ["3.4M", 3_400_000],
    ["1e5", 100000],
    ["2.5E-3", 0.0025],
    [".5", 0.5],
    [7, 7],
  ])("parses %p as %p", (input, expected) => {
    expect(parseDisplayNumber(input)).toBe(expected);
  });

  it.each([
    "5-6",
    "abc",
    "",
    "  ",
    "1,23",
    "12 apples",
    "1e",
    "K",
    "$",
    "1.2.3",
    null,
    undefined,
    NaN,
    Infinity,
    {},
  ])("never coerces %p to a number", (input) => {
    expect(parseDisplayNumber(input)).toBeNull();
  });
});
