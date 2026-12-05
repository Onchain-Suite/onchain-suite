// Common chain inputs (slugs, names, tickers) → a short display label. Covers
// the granular slugs the enrichment tables use (eth-mainnet, base-mainnet, …),
// the names/tickers a customer types in a CSV "Chain" column, and the network
// suffixes get stripped so eth-sepolia still reads as Ethereum.
export const CHAIN_LABELS: Record<string, string> = {
  eth: "Ethereum",
  ethereum: "Ethereum",
  mainnet: "Ethereum",
  // The coarse family label for a 0x wallet whose specific chain isn't known.
  // Kept as "EVM" (not title-cased to "Evm") and given the Ethereum mark below,
  // so an EVM contact shows a logo rather than the bare text "EVM".
  evm: "EVM",
  base: "Base",
  arb: "Arbitrum",
  arbitrum: "Arbitrum",
  "arbitrum-one": "Arbitrum",
  op: "Optimism",
  optimism: "Optimism",
  opt: "Optimism",
  polygon: "Polygon",
  matic: "Polygon",
  poly: "Polygon",
  bnb: "BNB Chain",
  bsc: "BNB Chain",
  avax: "Avalanche",
  avalanche: "Avalanche",
  sol: "Solana",
  solana: "Solana",
  // The rest of the chains Alchemy supports (mirrors ALCHEMY_NETWORK_BY_SLUG),
  // so the whole supported set gets a real label rather than a title-cased slug.
  zksync: "zkSync",
  celo: "Celo",
  sei: "Sei",
  adi: "ADI",
  hyperliquid: "Hyperliquid",
  monad: "Monad",
  robinhood: "Robinhood",
  // Sovren (sovr-1) - a Cosmos/CometBFT chain. Its slug keeps the `-1` suffix,
  // which resolveChainLabel does NOT strip (not a network suffix), so the key
  // must be the full `sovr-1`; `sovren` covers the alias the backend also sends.
  "sovr-1": "Sovren",
  sovren: "Sovren",
};
