import { describe, expect, it } from "vitest";

import { chainVisual, protocolVisual } from "@/audience/utils/icon-visuals";

describe("chainVisual", () => {
  it("lists a chain's logo sources: bundled, then DefiLlama, then Cloudinary", () => {
    expect(chainVisual("eth-mainnet")).toEqual({
      label: "Ethereum",
      abbr: "ETH",
      color: "#627EEA",
      logoUrls: [
        "/onchain/chains/ethereum.webp",
        "https://icons.llamao.fi/icons/chains/rsz_ethereum?w=48&h=48",
        "https://res.cloudinary.com/dwnkqkx8q/image/upload/onchain/chains/ethereum.svg",
      ],
    });
  });

  it("gives the EVM family the Ethereum mark instead of a bare 'EVM' text chip", () => {
    // A 0x contact's coarse family label is "EVM"; it should render the ETH logo
    // (the universal EVM symbol), not the word "EVM".
    expect(chainVisual("EVM")).toMatchObject({
      label: "EVM",
      abbr: "ETH",
      color: "#627EEA",
    });
    expect(chainVisual("EVM")?.logoUrls?.[0]).toBe(
      "/onchain/chains/ethereum.webp"
    );
  });

  it("falls back to label initials on a deterministic hue for unknown chains", () => {
    const v = chainVisual("zksync-era");
    expect(v?.label).toBe("Zksync Era");
    expect(v?.abbr).toBe("ZKS");
    // Deterministic: same input → same hue, so React keys stay stable.
    expect(v?.color).toBe(chainVisual("zksync-era")?.color);
    expect(v?.color).toMatch(/^hsl\(/);
  });

  it("returns null for a blank/non-string chain", () => {
    expect(chainVisual("")).toBeNull();
    expect(chainVisual(undefined)).toBeNull();
  });
});

describe("protocolVisual", () => {
  it("maps a curated protocol, stripping the version suffix, with a real logo", () => {
    expect(protocolVisual("aave_v3")).toEqual({
      label: "Aave",
      abbr: "AAVE",
      color: "#B6509E",
      logoUrls: ["https://icons.llamao.fi/icons/protocols/aave?w=48&h=48"],
    });
    expect(protocolVisual("uniswap-v3")?.label).toBe("Uniswap");
    expect(protocolVisual("uniswap-v3")?.logoUrls?.[0]).toContain(
      "protocols/uniswap"
    );
    expect(protocolVisual("compound_v2")?.abbr).toBe("COMP");
  });

  it("resolves a non-curated protocol from the DefiLlama registry (name + logo)", () => {
    // Not in the hand-curated set, but in the 110-protocol local registry.
    const v = protocolVisual("pancakeswap");
    expect(v?.label).toBe("PancakeSwap");
    expect(v?.logoUrls?.[0]).toContain("icons/protocols/pancakeswap");
    // Version suffix still strips to the brand: raydium_v3 → Raydium.
    expect(protocolVisual("raydium_v3")?.label).toBe("Raydium");
  });

  it("title-cases a protocol that's in neither the curated set nor the registry", () => {
    const v = protocolVisual("frax_lend");
    expect(v?.label).toBe("Frax Lend");
    expect(v?.color).toMatch(/^hsl\(/);
    expect(v?.logoUrls).toBeUndefined();
    // Same family → same hue regardless of version, so chips stay stable.
    expect(protocolVisual("frax_lend_v2")?.color).toBe(v?.color);
  });

  it("returns null for a blank/non-string protocol", () => {
    expect(protocolVisual("")).toBeNull();
    expect(protocolVisual(undefined)).toBeNull();
  });
});
