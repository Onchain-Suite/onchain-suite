/**
 * Backend contracts for the per-wallet on-chain summary
 * (`POST /audience/wallets/onchain-summary`).
 *
 * Types only - no runtime code.
 */

/** One token a wallet holds, for the Tokens column's icon chip. */
export interface WalletTokenChip {
  symbol: string | null;
  name: string | null;
  logoUrl: string | null;
  /** Chain slug the holding is on; lets a logo-less token (WETH, a synthetic)
   *  fall back to its chain icon. Absent until the backend field ships. */
  chain?: string | null;
}

/** A DeFi protocol resolved against the DefiLlama catalogue (Apps column):
 *  the wallet's slug, its brand name, and ordered logo sources. */
export interface WalletProtocolChip {
  slug: string;
  name: string | null;
  logoUrls: string[];
}

/** One wallet's on-chain summary from POST /audience/wallets/onchain-summary:
 *  the chains it's active on, the DeFi protocols it uses, and its top tokens. */
export interface WalletOnchainSummaryEntry {
  chains: string[];
  /** Raw protocol slugs (back-compat); prefer `protocolChips` for display. */
  protocols: string[];
  /** Protocols resolved to name + logo from the catalogue. Absent on older
   *  backends, so the client falls back to `protocols`. */
  protocolChips?: WalletProtocolChip[];
  tokens: WalletTokenChip[];
}

/** Keyed by lowercased wallet address; wallets with no activity are absent. */
export type WalletOnchainSummaryMap = Record<string, WalletOnchainSummaryEntry>;
