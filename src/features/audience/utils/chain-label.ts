import { CHAIN_LABELS } from "@/audience/constants/chain-labels";
import { toTitleCase } from "@/audience/utils/text";

/**
 * Normalize a chain value to a display label. Returns null for a blank/non-string
 * input; an unknown-but-present value is title-cased so a custom chain still
 * shows rather than vanishing.
 */
export function resolveChainLabel(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const key = input.trim().toLowerCase();
  if (!key) return null;
  const bare = key.replace(/-(mainnet|testnet|sepolia|goerli|devnet)$/, "");
  return CHAIN_LABELS[key] ?? CHAIN_LABELS[bare] ?? toTitleCase(key);
}

/** Coarse chain family inferred from an address shape, when no explicit chain
 * is known. EVM = 0x + 40 hex; Solana = base58. Null for anything else. */
function walletFamilyLabel(wallet: string): string | null {
  if (!wallet) return null;
  if (/^0x[0-9a-fA-F]{40}$/.test(wallet)) return "EVM";
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(wallet)) return "Solana";
  return null;
}

/**
 * The chain to badge on a contact row. Prefers an explicit chain from the
 * profile's `wallets[].chain` or `attributes.chain` (what a CSV import writes),
 * and falls back to the family inferred from the wallet address. Returns null
 * when there is no wallet or nothing can be determined - callers only render a
 * chain for wallet-bearing contacts.
 */
export function extractChain(
  profile: unknown,
  walletFull: string
): string | null {
  if (!walletFull) return null;
  if (profile && typeof profile === "object") {
    const { wallets, attributes: attrs } = profile as Record<string, unknown>;
    const fromWallet =
      Array.isArray(wallets) && wallets[0] && typeof wallets[0] === "object"
        ? (wallets[0] as Record<string, unknown>).chain
        : undefined;
    const fromAttr =
      attrs && typeof attrs === "object"
        ? (attrs as Record<string, unknown>).chain
        : undefined;
    const explicit =
      resolveChainLabel(fromWallet) ?? resolveChainLabel(fromAttr);
    if (explicit) return explicit;
  }
  return walletFamilyLabel(walletFull);
}

export interface ChainMeta {
  key: string;
  name: string;
}

const normalizeChainKey = (raw: unknown) => {
  if (typeof raw !== "string") return "";
  return raw.trim().toLowerCase();
};

interface ChainMetaAlias {
  keys: readonly string[];
  meta: ChainMeta;
}

const CHAIN_META_ALIASES: readonly ChainMetaAlias[] = [
  {
    keys: ["ethereum", "eth", "mainnet"],
    meta: { key: "ethereum", name: "Ethereum" },
  },
  { keys: ["polygon", "matic"], meta: { key: "polygon", name: "Polygon" } },
  {
    keys: ["arbitrum", "arb", "arbitrum-one"],
    meta: { key: "arbitrum", name: "Arbitrum" },
  },
  { keys: ["optimism", "op"], meta: { key: "optimism", name: "Optimism" } },
  { keys: ["base"], meta: { key: "base", name: "Base" } },
  { keys: ["solana", "sol"], meta: { key: "solana", name: "Solana" } },
  {
    keys: ["bsc", "bnb", "binance", "bnbchain"],
    meta: { key: "bnb", name: "BNB Chain" },
  },
  { keys: ["adi", "adi-mainnet"], meta: { key: "adi", name: "ADI" } },
  { keys: ["adi-testnet"], meta: { key: "adi", name: "ADI Testnet" } },
];

/**
 * Canonical key and display name for a raw chain value. An unknown chain keeps
 * its trimmed input as the name; null for a blank value.
 */
export function getChainMeta(raw: unknown): ChainMeta | null {
  const key = normalizeChainKey(raw);
  if (!key) return null;
  const known = CHAIN_META_ALIASES.find((entry) => entry.keys.includes(key));
  if (known) return { ...known.meta };
  const fallbackName = raw && typeof raw === "string" ? raw.trim() : "Chain";
  if (fallbackName.length === 0) return null;
  return { key, name: fallbackName };
}
