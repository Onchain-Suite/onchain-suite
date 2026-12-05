import { describe, expect, it } from "vitest";

import {
  deriveDisplayName,
  extractWalletFields,
  isSyntheticWalletEmail,
  normalizeTags,
  shortenWallet,
} from "@/audience/utils/contact-identity";

describe("contact identity", () => {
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
});

describe("isSyntheticWalletEmail", () => {
  it("flags any onchainsuite.local address and nothing else", () => {
    expect(isSyntheticWalletEmail("0xabc@wallet.onchainsuite.local")).toBe(
      true
    );
    expect(isSyntheticWalletEmail("zk_1@contact.onchainsuite.local")).toBe(
      true
    );
    expect(isSyntheticWalletEmail("a@example.com")).toBe(false);
    expect(isSyntheticWalletEmail(undefined)).toBe(false);
  });
});
