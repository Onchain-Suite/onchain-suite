import { describe, expect, it } from "vitest";

import {
  chainVisual,
  deriveDisplayName,
  extractChain,
  extractSocialHandles,
  extractWalletFields,
  hashHue,
  normalizeTags,
  profileReach,
  protocolVisual,
  resolveChainLabel,
  shortenWallet,
} from ".";

describe("audience utils", () => {
  it("normalizes tags from strings and objects", () => {
    expect(normalizeTags(["vip", { name: "newsletter" }, { id: "x" }])).toEqual(
      ["vip", "newsletter", "x"]
    );
    expect(normalizeTags([{ name: "  " }, null, 1])).toEqual([]);
  });

  it("shortens wallet addresses", () => {
    expect(shortenWallet("")).toBe("");
    expect(shortenWallet("0x1234")).toBe("0x1234");
    expect(shortenWallet("0x1234567890abcdef1234567890abcdef12345678")).toBe(
      "0x1234…5678"
    );
    // Solana base58 (no 0x) must truncate too, not display in full.
    expect(shortenWallet("2s2ecWW7srS3mG22sN29qFYKTPVcvi6a57kETen29jy8")).toBe(
      "2s2ecW…9jy8"
    );
  });

  it("extracts wallet fields from different shapes", () => {
    expect(
      extractWalletFields({
        walletAddress: "0x1234567890abcdef1234567890abcdef12345678",
      })
    ).toEqual({
      walletFull: "0x1234567890abcdef1234567890abcdef12345678",
      wallet: "0x1234…5678",
    });
    expect(extractWalletFields({ wallet: { address: "0xabc" } })).toEqual({
      walletFull: "0xabc",
      wallet: "0xabc",
    });
    expect(extractWalletFields({ wallets: [{ address: "0xdef" }] })).toEqual({
      walletFull: "0xdef",
      wallet: "0xdef",
    });
  });

  it("derives a display name from name/email/wallet", () => {
    expect(
      deriveDisplayName({ name: "Alice Smith", email: "alice@example.com" })
    ).toBe("Alice Smith");
    expect(deriveDisplayName({ email: "lucas.martin@example.com" })).toBe(
      "Lucas Martin"
    );
    expect(
      deriveDisplayName({
        email: "x@example.com",
        walletAddress: "0x1234567890abcdef1234567890abcdef12345678",
      })
    ).toBe("X");
  });

  it("hashes a string to a stable hue", () => {
    const a = hashHue("abc");
    const b = hashHue("abc");
    expect(a).toBe(b);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(360);
  });
});

describe("extractSocialHandles", () => {
  it("reads X from `x`/`twitter`, plus telegram/discord/farcaster/ens (callers pass the attributes object)", () => {
    expect(
      extractSocialHandles({
        x: "ruthybuilds",
        telegram: "tg_handle",
        discord: "user#1234",
        farcaster: "ada.fc",
        ens: "ada.eth",
      })
    ).toEqual({
      twitter: "ruthybuilds",
      telegram: "tg_handle",
      discord: "user#1234",
      farcaster: "ada.fc",
      ens: "ada.eth",
    });
  });

  it("accepts `warpcast` as a farcaster alias and reads handles off the root", () => {
    expect(extractSocialHandles({ warpcast: "ada.fc" })).toEqual({
      farcaster: "ada.fc",
    });
  });

  it("returns an empty object when there are no handles", () => {
    expect(extractSocialHandles({ email: "a@b.com" })).toEqual({});
  });
});

describe("profileReach", () => {
  it("counts an imported contact with a plain email as email-reachable (no channels object)", () => {
    // The exact case /audience/overview under-counts: present email, unverified,
    // no channels payload. Must be email-reachable, not push.
    expect(profileReach({ email: "a@b.com", status: "pending" })).toEqual({
      email: true,
      push: false,
    });
  });

  it("prefers the server channels object when present", () => {
    expect(
      profileReach({
        email: "a@b.com",
        channels: { email: false, inapp: true },
      })
    ).toEqual({ email: false, push: true });
  });

  it("treats a synthetic wallet-placeholder email as no email channel", () => {
    expect(profileReach({ email: "0xabc@wallet.onchainsuite.local" })).toEqual({
      email: false,
      push: false,
    });
  });

  it("is push-reachable from a wallet, and a verified wallet is email-reachable", () => {
    expect(
      profileReach({
        walletAddress: "0x1111111111111111111111111111111111111111",
        status: "verified",
      })
    ).toEqual({ email: true, push: true });
    expect(
      profileReach({
        walletAddress: "0x2222222222222222222222222222222222222222",
        status: "pending",
      })
    ).toEqual({ email: false, push: true });
  });
});

describe("chain labels", () => {
  const EVM = "0x1234567890abcdef1234567890abcdef12345678";
  const SOL = "7EYnhQoR9YM3N7UoaKRoA44Uy8JeaZV3qyouov87awMs";

  it("normalizes slugs, names and tickers to a display label", () => {
    expect(resolveChainLabel("eth-mainnet")).toBe("Ethereum");
    expect(resolveChainLabel("Ethereum")).toBe("Ethereum");
    expect(resolveChainLabel("base")).toBe("Base");
    expect(resolveChainLabel("SOL")).toBe("Solana");
    expect(resolveChainLabel("arbitrum")).toBe("Arbitrum");
    // Unknown-but-present is title-cased, not dropped.
    expect(resolveChainLabel("zksync-era")).toBe("Zksync Era");
    expect(resolveChainLabel("")).toBeNull();
    expect(resolveChainLabel(undefined)).toBeNull();
  });

  it("prefers an explicit chain from wallets[] or attributes", () => {
    expect(extractChain({ wallets: [{ chain: "base-mainnet" }] }, EVM)).toBe(
      "Base"
    );
    expect(extractChain({ attributes: { chain: "polygon" } }, EVM)).toBe(
      "Polygon"
    );
  });

  it("falls back to the address family when no explicit chain", () => {
    expect(extractChain({}, EVM)).toBe("EVM");
    expect(extractChain({}, SOL)).toBe("Solana");
  });

  it("returns null for a contact with no wallet (never badge email-only rows)", () => {
    expect(extractChain({ attributes: { chain: "base" } }, "")).toBeNull();
  });

  it("cascades chain logos: our Cloudinary SVG first, then DefiLlama", () => {
    expect(chainVisual("eth-mainnet")).toEqual({
      label: "Ethereum",
      abbr: "ETH",
      color: "#627EEA",
      logoUrls: [
        "https://res.cloudinary.com/dwnkqkx8q/image/upload/onchain/chains/ethereum.svg",
        "https://icons.llamao.fi/icons/chains/rsz_ethereum",
      ],
    });
    // BNB Chain's Cloudinary slug is overridden to "bnb"; DefiLlama uses "binance".
    expect(chainVisual("bsc-mainnet")?.logoUrls).toEqual([
      "https://res.cloudinary.com/dwnkqkx8q/image/upload/onchain/chains/bnb.svg",
      "https://icons.llamao.fi/icons/chains/rsz_binance",
    ]);
  });

  it("gives the EVM family the Ethereum mark instead of a bare 'EVM' text chip", () => {
    // A 0x contact's coarse family label is "EVM"; it should render the ETH logo
    // (the universal EVM symbol), not the word "EVM".
    expect(chainVisual("EVM")).toEqual({
      label: "EVM",
      abbr: "ETH",
      color: "#627EEA",
      logoUrls: [
        "https://res.cloudinary.com/dwnkqkx8q/image/upload/onchain/chains/ethereum.svg",
        "https://icons.llamao.fi/icons/chains/rsz_ethereum",
      ],
    });
  });

  it("covers the whole Alchemy set — a non-DefiLlama chain still gets a Cloudinary URL", () => {
    // ADI ships a locally-bundled SVG, tried FIRST (zero external dependency),
    // then the Cloudinary source. Celo has no local logo, so Cloudinary-only —
    // uploading onchain/chains/<slug>.svg is all it takes to add a chain's logo.
    expect(chainVisual("adi-mainnet")).toMatchObject({ label: "ADI" });
    expect(chainVisual("adi-mainnet")?.logoUrls).toEqual([
      "/onchain/chains/adi.svg",
      "https://res.cloudinary.com/dwnkqkx8q/image/upload/onchain/chains/adi.svg",
    ]);
    expect(chainVisual("celo-mainnet")?.logoUrls).toEqual([
      "https://res.cloudinary.com/dwnkqkx8q/image/upload/onchain/chains/celo.svg",
    ]);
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

describe("portfolioUsd / readOnchainFreshness", () => {
  it("reads the portfolio figure, never inventing one", async () => {
    const { portfolioUsd } = await import("./index");
    expect(portfolioUsd({ onchain: { portfolioValueUsd: 12.5 } })).toBe(12.5);
    expect(portfolioUsd({ onchain: { portfolioValueUsd: null } })).toBeNull();
    expect(portfolioUsd({})).toBeNull();
  });

  it("reads as-of and partial from a list row or a profile summary", async () => {
    const { readOnchainFreshness } = await import("./index");
    expect(
      readOnchainFreshness({
        onchain: { asOf: "2026-11-03T10:00:00.000Z", partial: true },
      })
    ).toEqual({ asOf: "2026-11-03T10:00:00.000Z", partial: true });
    expect(
      readOnchainFreshness({
        onchainSummary: { freshness: { asOf: null, partial: false } },
      })
    ).toEqual({ asOf: null, partial: false });
  });

  it("an older response without freshness is unknown, not complete", async () => {
    const { readOnchainFreshness } = await import("./index");
    expect(readOnchainFreshness({ onchain: { portfolioValueUsd: 5 } })).toEqual(
      {
        asOf: null,
        partial: null,
      }
    );
    expect(
      readOnchainFreshness({ onchain: { asOf: "yesterday" } }).asOf
    ).toBeNull();
  });
});
