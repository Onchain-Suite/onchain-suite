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
});
