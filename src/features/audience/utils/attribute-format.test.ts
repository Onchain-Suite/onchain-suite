import { describe, expect, it } from "vitest";

import {
  formatAsOf,
  formatAttributeValue,
  formatUsd,
  isAddressLike,
} from "@/audience/utils/attribute-format";

describe("isAddressLike", () => {
  it("matches 0x addresses only", () => {
    expect(isAddressLike(`0x${"a".repeat(40)}`)).toBe(true);
    expect(isAddressLike("0x123")).toBe(false);
    expect(isAddressLike(5)).toBe(false);
  });
});

describe("formatAttributeValue", () => {
  it("formats by type", () => {
    expect(formatAttributeValue(null)).toBe("");
    expect(formatAttributeValue(true)).toBe("Yes");
    expect(formatAttributeValue(false)).toBe("No");
    expect(formatAttributeValue(1234)).toBe((1234).toLocaleString());
    expect(formatAttributeValue("  hi ")).toBe("hi");
    expect(formatAttributeValue("   ")).toBe("");
  });

  it("shortens addresses and joins arrays, skipping empties", () => {
    expect(formatAttributeValue(`0x${"1".repeat(40)}`)).toBe("0x1111…1111");
    expect(formatAttributeValue(["a", "", "b"])).toBe("a, b");
  });

  it("serializes plain objects", () => {
    expect(formatAttributeValue({ a: 1 })).toBe('{"a":1}');
  });
});

describe("formatUsd", () => {
  it("formats whole dollars", () => {
    expect(formatUsd(1234.56)).toBe("$1,235");
  });
});

describe("formatAsOf", () => {
  it("returns null for missing or invalid stamps", () => {
    expect(formatAsOf(null)).toBeNull();
    expect(formatAsOf("nope")).toBeNull();
  });

  it("prefixes a readable date", () => {
    expect(formatAsOf("2026-11-03T10:00:00.000Z")).toBe("as of 3 Nov 2026");
  });
});
