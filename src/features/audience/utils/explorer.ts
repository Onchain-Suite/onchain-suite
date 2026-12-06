type AddressFamily = "evm" | "solana";

interface ExplorerEntry {
  family: AddressFamily;
  /** Base URL up to and including the address path segment, with trailing slash. */
  base: string;
  /** Lowercase aliases: slugs, display names (slugified) and numeric chain ids. */
  aliases: readonly string[];
}

const EXPLORERS: readonly ExplorerEntry[] = [
  {
    family: "evm",
    base: "https://etherscan.io/address/",
    aliases: ["ethereum", "eth", "mainnet", "eth-mainnet", "1"],
  },
  {
    family: "evm",
    base: "https://basescan.org/address/",
    aliases: ["base", "base-mainnet", "8453"],
  },
  {
    family: "evm",
    base: "https://arbiscan.io/address/",
    aliases: ["arbitrum", "arb", "arbitrum-one", "arb-mainnet", "42161"],
  },
  {
    family: "evm",
    base: "https://optimistic.etherscan.io/address/",
    aliases: ["optimism", "op", "opt", "opt-mainnet", "10"],
  },
  {
    family: "evm",
    base: "https://polygonscan.com/address/",
    aliases: ["polygon", "matic", "poly", "polygon-mainnet", "137"],
  },
  {
    family: "evm",
    base: "https://bscscan.com/address/",
    aliases: ["bsc", "bnb", "bnb-chain", "bnbchain", "binance", "56"],
  },
  {
    family: "evm",
    base: "https://snowtrace.io/address/",
    aliases: ["avalanche", "avax", "avalanche-c-chain", "43114"],
  },
  {
    family: "evm",
    base: "https://explorer.zksync.io/address/",
    aliases: ["zksync", "zksync-era", "324"],
  },
  {
    family: "evm",
    base: "https://celoscan.io/address/",
    aliases: ["celo", "42220"],
  },
  {
    // The coarse "EVM" label names no chain. An EVM address is the same on
    // every EVM chain, so link the multichain view instead of guessing one.
    family: "evm",
    base: "https://blockscan.com/address/",
    aliases: ["evm", "evm-compatible"],
  },
  {
    family: "solana",
    base: "https://solscan.io/account/",
    aliases: ["solana", "sol", "solana-mainnet"],
  },
];

const BY_ALIAS = new Map<string, ExplorerEntry>(
  EXPLORERS.flatMap((entry) =>
    entry.aliases.map((alias) => [alias, entry] as const)
  )
);

const slug = (raw: string) => raw.trim().toLowerCase().replace(/\s+/g, "-");

/**
 * Block-explorer URL for a wallet on a chain, or null when the chain is
 * unknown (testnets included), the address is blank, or the address shape
 * does not belong to the chain's family. A wrong chain link is a wrong
 * figure, so no link beats a guess; the coarse "EVM" label gets the
 * multichain explorer, which makes no claim about which chain. `chain` may be a
 * slug, display name (any case) or numeric chain id. The address is
 * URL-encoded, never interpolated raw.
 */
export function explorerAddressUrl(
  chain: string | number | null | undefined,
  address: string | null | undefined
): string | null {
  if (chain === null || chain === undefined) return null;
  if (typeof address !== "string") return null;
  const trimmed = address.trim();
  if (trimmed.length === 0) return null;
  const key = typeof chain === "number" ? String(chain) : slug(String(chain));
  const entry = BY_ALIAS.get(key);
  if (!entry) return null;
  const isHex = /^0x/i.test(trimmed);
  if (entry.family === "evm" && !isHex) return null;
  if (entry.family === "solana" && isHex) return null;
  return `${entry.base}${encodeURIComponent(trimmed)}`;
}
