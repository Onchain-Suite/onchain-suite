import { describe, expect, it } from "vitest";

import {
  formatAxisTick,
  prettifyLabel,
  slugify,
  truncateMiddle,
} from "./report-format";

describe("prettifyLabel", () => {
  it("title-cases snake_case keys", () => {
    expect(prettifyLabel("total_usd_value")).toBe("Total Usd Value");
  });
  it("handles empty input", () => {
    expect(prettifyLabel("")).toBe("");
  });
});

describe("truncateMiddle", () => {
  it("leaves short values alone", () => {
    expect(truncateMiddle("0xabc", 6, 4)).toBe("0xabc");
    expect(truncateMiddle("a".repeat(13), 6, 4)).toBe("a".repeat(13));
  });
  it("shortens past the threshold with an ellipsis", () => {
    expect(truncateMiddle("0x1234567890abcdef", 6, 4)).toBe("0x1234…cdef");
  });
  it("handles empty string", () => {
    expect(truncateMiddle("")).toBe("");
  });
});

describe("formatAxisTick", () => {
  it("compacts numbers", () => {
    expect(formatAxisTick(1500)).toBe("1.5K");
  });
  it("shortens ISO dates", () => {
    const out = formatAxisTick("2026-03-05");
    expect(out).not.toContain("2026-03-05");
    expect(out.length).toBeGreaterThan(0);
  });
  it("keeps an unparseable date-like string", () => {
    expect(formatAxisTick("2026-99-99")).toBe("2026-99-99");
  });
  it("shortens long identifiers", () => {
    expect(formatAxisTick("0x1234567890abcdef1234")).toBe("0x123456…1234");
  });
  it("renders null and undefined as empty text", () => {
    expect(formatAxisTick(null)).toBe("");
    expect(formatAxisTick(undefined)).toBe("");
  });
});

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("  Top Wallets by USD!! ")).toBe("top-wallets-by-usd");
  });
  it("caps at 48 chars", () => {
    expect(slugify("a".repeat(100))).toHaveLength(48);
  });
  it("returns empty for symbols only", () => {
    expect(slugify("***")).toBe("");
  });
});
