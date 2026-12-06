import { describe, expect, it } from "vitest";

import {
  reportCellText,
  virtualPadding,
  walletColumnKeys,
} from "./report-table";

describe("walletColumnKeys", () => {
  it("collects only wallet columns", () => {
    const set = walletColumnKeys([
      { key: "addr", type: "wallet" },
      { key: "n", type: "number" },
    ]);
    expect([...set]).toEqual(["addr"]);
  });
  it("returns an empty set for no columns", () => {
    expect(walletColumnKeys([]).size).toBe(0);
  });
});

describe("reportCellText", () => {
  const wallets = new Set(["addr"]);
  it("renders null, undefined and missing cells as empty text", () => {
    expect(reportCellText({ a: null }, "a", wallets)).toBe("");
    expect(reportCellText({}, "missing", wallets)).toBe("");
  });
  it("passes wallet values through as strings", () => {
    expect(reportCellText({ addr: "0xAbC" }, "addr", wallets)).toBe("0xAbC");
  });
  it("prefers the _formatted sibling", () => {
    expect(
      reportCellText({ bal: "2500000", bal_formatted: "2.5" }, "bal", wallets)
    ).toBe("2.5");
  });
  it("stringifies non-numeric values", () => {
    expect(reportCellText({ name: "alice" }, "name", wallets)).toBe("alice");
    expect(reportCellText({ ok: true }, "ok", wallets)).toBe("true");
  });
});

describe("virtualPadding", () => {
  it("is zero with no items", () => {
    expect(virtualPadding([], 1000)).toEqual({ top: 0, bottom: 0 });
  });
  it("spaces above and below the window", () => {
    expect(
      virtualPadding(
        [
          { start: 82, end: 123 },
          { start: 123, end: 164 },
        ],
        1000
      )
    ).toEqual({ top: 82, bottom: 836 });
  });
});
