import { describe, expect, it } from "vitest";

import { explorerAddressUrl } from "./explorer";

const EVM = "0x1234567890abcdef1234567890abcdef12345678";
const SOL = "DYw8jCTfwHNRJhhmFcbXvVDTqWMEVFBX6ZKUmG5CNSKK";

describe("explorerAddressUrl", () => {
  it("maps EVM chains to their own explorer", () => {
    expect(explorerAddressUrl("ethereum", EVM)).toBe(
      `https://etherscan.io/address/${EVM}`
    );
    expect(explorerAddressUrl("base", EVM)).toContain("basescan.org");
    expect(explorerAddressUrl("arbitrum", EVM)).toContain("arbiscan.io");
    expect(explorerAddressUrl("optimism", EVM)).toContain(
      "optimistic.etherscan.io"
    );
    expect(explorerAddressUrl("polygon", EVM)).toContain("polygonscan.com");
    expect(explorerAddressUrl("bsc", EVM)).toContain("bscscan.com");
    expect(explorerAddressUrl("avalanche", EVM)).toContain("snowtrace.io");
  });

  it("is case-insensitive and accepts display names and aliases", () => {
    expect(explorerAddressUrl("BASE", EVM)).toContain("basescan.org");
    expect(explorerAddressUrl("  Arbitrum One ", EVM)).toContain("arbiscan.io");
    expect(explorerAddressUrl("BNB Chain", EVM)).toContain("bscscan.com");
    expect(explorerAddressUrl("matic", EVM)).toContain("polygonscan.com");
  });

  it("accepts numeric chain ids as number or string", () => {
    expect(explorerAddressUrl(8453, EVM)).toContain("basescan.org");
    expect(explorerAddressUrl("137", EVM)).toContain("polygonscan.com");
    expect(explorerAddressUrl(1, EVM)).toContain("etherscan.io");
    expect(explorerAddressUrl(999999, EVM)).toBeNull();
  });

  it("links Solana to Solscan and keeps families apart", () => {
    expect(explorerAddressUrl("solana", SOL)).toBe(
      `https://solscan.io/account/${SOL}`
    );
    expect(explorerAddressUrl("sol", SOL)).toContain("solscan.io");
    expect(explorerAddressUrl("solana", EVM)).toBeNull();
    expect(explorerAddressUrl("ethereum", SOL)).toBeNull();
  });

  it("returns null for unknown, coarse, testnet or missing chains", () => {
    expect(explorerAddressUrl("somechain", EVM)).toBeNull();
    expect(explorerAddressUrl("sepolia", EVM)).toBeNull();
    expect(explorerAddressUrl("", EVM)).toBeNull();
    expect(explorerAddressUrl(null, EVM)).toBeNull();
    expect(explorerAddressUrl(undefined, EVM)).toBeNull();
  });

  it("returns null for a missing or blank address", () => {
    expect(explorerAddressUrl("ethereum", "")).toBeNull();
    expect(explorerAddressUrl("ethereum", "   ")).toBeNull();
    expect(explorerAddressUrl("ethereum", null)).toBeNull();
    expect(explorerAddressUrl("ethereum", undefined)).toBeNull();
  });

  it("URL-encodes a hostile address instead of injecting it", () => {
    const evil = '0x1/../../evil?x=1#"><script>alert(1)</script>';
    const url = explorerAddressUrl("ethereum", evil);
    expect(url).toBe(
      `https://etherscan.io/address/${encodeURIComponent(evil)}`
    );
    expect(url).not.toContain("<");
    expect(url).not.toContain('"');
    expect(url?.slice("https://etherscan.io/address/".length)).not.toMatch(
      /[/?#]/
    );
    expect(new URL(url as string).host).toBe("etherscan.io");
  });

  it("links the coarse EVM label to the multichain explorer, not a guessed chain", () => {
    expect(explorerAddressUrl("EVM", EVM)).toBe(
      `https://blockscan.com/address/${EVM}`
    );
    expect(explorerAddressUrl(" evm ", EVM)).toContain("blockscan.com");
    expect(explorerAddressUrl("EVM", EVM)).not.toContain("etherscan.io");
  });

  it("gives no EVM link for a non-hex address or a blank one", () => {
    expect(
      explorerAddressUrl("EVM", "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU")
    ).toBeNull();
    expect(explorerAddressUrl("EVM", "   ")).toBeNull();
  });
});
