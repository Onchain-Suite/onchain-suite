import { describe, expect, it } from "vitest";

import {
  contractId,
  contractName,
  isAmount,
  isWallet,
  triggerCondition,
} from "./triggers";

describe("trigger helpers", () => {
  it("names contracts by chain and lowercased address", () => {
    const c = {
      chain: "base",
      address: "0xABCDEF0000000000000000000000000000001234",
    };
    expect(contractId(c)).toBe(
      "base:0xabcdef0000000000000000000000000000001234"
    );
    expect(contractName(c)).toBe("0xABCD…1234 on base");
    expect(contractName({ ...c, label: "Vault" })).toBe("Vault on base");
  });

  it("describes the condition", () => {
    expect(
      triggerCondition({ event: "Deposit", min_amount: "100", token: "USDC" })
    ).toBe("Deposit of 100 USDC or more");
    expect(
      triggerCondition({ event: "Deposit", min_amount: null, token: null })
    ).toBe("Deposit, any amount");
  });

  it("validates wallets and amounts", () => {
    expect(isWallet(`0x${"a".repeat(40)}`)).toBe(true);
    expect(isWallet("So11111111111111111111111111111111111111112")).toBe(true);
    expect(isWallet("ada@example.com")).toBe(false);
    expect(isAmount("100.5")).toBe(true);
    expect(isAmount("0")).toBe(false);
    expect(isAmount("1e3")).toBe(false);
  });
});
