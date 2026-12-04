import { describe, expect, it } from "vitest";

import { chainCloudinarySlug, chainLogoUrls } from "./chain-logos";

const CLOUDINARY = "https://res.cloudinary.com/dwnkqkx8q/image/upload";

describe("chainLogoUrls", () => {
  it("tries the bundled logo, then DefiLlama, then Cloudinary", () => {
    expect(chainLogoUrls("BNB Chain")).toEqual([
      "/onchain/chains/bnb.webp",
      "https://icons.llamao.fi/icons/chains/rsz_binance?w=48&h=48",
      `${CLOUDINARY}/onchain/chains/bnb.svg`,
    ]);
  });

  // Each of these used to start with a Cloudinary 404.
  it.each([
    "Ethereum",
    "EVM",
    "Base",
    "Arbitrum",
    "Optimism",
    "Polygon",
    "BNB Chain",
    "Avalanche",
    "Solana",
    "zkSync",
    "Celo",
    "Sei",
    "Hyperliquid",
    "Monad",
    "Robinhood",
    "ADI",
    "Sovren",
  ])("ships a logo for %s", (label) => {
    expect(chainLogoUrls(label)[0]).toMatch(/^\/onchain\/chains\//);
  });

  it("skips DefiLlama for a chain it does not carry", () => {
    expect(chainLogoUrls("ADI")).toEqual([
      "/onchain/chains/adi.svg",
      `${CLOUDINARY}/onchain/chains/adi.svg`,
    ]);
  });

  it("still tries Cloudinary for a chain with no bundled logo", () => {
    expect(chainLogoUrls("Zksync Era")).toEqual([
      `${CLOUDINARY}/onchain/chains/zksync-era.svg`,
    ]);
  });
});

describe("chainCloudinarySlug", () => {
  it("lowercases and hyphenates, with overrides for odd labels", () => {
    expect(chainCloudinarySlug("Zksync Era")).toBe("zksync-era");
    expect(chainCloudinarySlug("BNB Chain")).toBe("bnb");
    expect(chainCloudinarySlug("EVM")).toBe("ethereum");
  });
});
