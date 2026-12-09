import { describe, expect, it } from "vitest";

import {
  checkEvmAddress,
  keccak256Hex,
  toChecksumAddress,
} from "./evm-address";

const utf8 = (s: string) => new TextEncoder().encode(s);

describe("keccak256Hex", () => {
  it("matches the known Ethereum vectors", () => {
    expect(keccak256Hex(utf8(""))).toBe(
      "c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470"
    );
    // topic0 of Transfer(address,address,uint256).
    expect(keccak256Hex(utf8("Transfer(address,address,uint256)"))).toBe(
      "ddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef"
    );
  });

  it("handles input longer than one 136-byte block", () => {
    expect(keccak256Hex(utf8("a".repeat(200)))).toHaveLength(64);
    expect(keccak256Hex(utf8("a".repeat(200)))).not.toBe(
      keccak256Hex(utf8("a".repeat(201)))
    );
  });
});

describe("toChecksumAddress", () => {
  it.each([
    "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed",
    "0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359",
    "0xdbF03B407c01E7cD3CBea99509d93f8DDDC8C6FB",
    "0xD1220A0cf47c7B9Be7A2E6BA89F429762e7b9aDb",
    "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  ])("reproduces the EIP-55 form of %s", (address) => {
    expect(toChecksumAddress(address.toLowerCase())).toBe(address);
  });
});

describe("checkEvmAddress", () => {
  const USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";

  it("accepts lowercase and returns the checksum", () => {
    expect(checkEvmAddress(`  ${USDC.toLowerCase()} `)).toEqual({
      ok: true,
      address: USDC,
    });
  });

  it("accepts a correct mixed-case address", () => {
    expect(checkEvmAddress(USDC)).toEqual({ ok: true, address: USDC });
  });

  it("refuses a mixed-case address with a flipped letter", () => {
    expect(
      checkEvmAddress("0x833589FCD6eDb6E08f4c7C32D4f71b54bdA02913")
    ).toEqual({ ok: false, reason: "checksum" });
  });

  it("names empty and malformed input apart", () => {
    expect(checkEvmAddress("")).toEqual({ ok: false, reason: "empty" });
    expect(checkEvmAddress("0x123")).toEqual({ ok: false, reason: "format" });
    expect(checkEvmAddress("So1ana1111111111111111111111111111111111")).toEqual(
      { ok: false, reason: "format" }
    );
  });
});
