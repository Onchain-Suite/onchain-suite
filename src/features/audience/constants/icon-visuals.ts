import type { IconVisual } from "@/audience/types/icon-visual";

// Brand colors + tickers for the chains enrichment covers. Keyed the same way
// resolveChainLabel matches (bare slug with the network suffix stripped).
export const CHAIN_VISUALS: Record<
  string,
  Pick<IconVisual, "abbr" | "color">
> = {
  eth: { abbr: "ETH", color: "#627EEA" },
  ethereum: { abbr: "ETH", color: "#627EEA" },
  mainnet: { abbr: "ETH", color: "#627EEA" },
  base: { abbr: "BASE", color: "#0052FF" },
  arb: { abbr: "ARB", color: "#28A0F0" },
  arbitrum: { abbr: "ARB", color: "#28A0F0" },
  "arbitrum-one": { abbr: "ARB", color: "#28A0F0" },
  op: { abbr: "OP", color: "#FF0420" },
  opt: { abbr: "OP", color: "#FF0420" },
  optimism: { abbr: "OP", color: "#FF0420" },
  polygon: { abbr: "POL", color: "#8247E5" },
  matic: { abbr: "POL", color: "#8247E5" },
  poly: { abbr: "POL", color: "#8247E5" },
  bnb: { abbr: "BNB", color: "#F3BA2F" },
  bsc: { abbr: "BNB", color: "#F3BA2F" },
  avax: { abbr: "AVAX", color: "#E84142" },
  avalanche: { abbr: "AVAX", color: "#E84142" },
  sol: { abbr: "SOL", color: "#14F195" },
  solana: { abbr: "SOL", color: "#14F195" },
  // The EVM family shows the Ethereum mark (the universal EVM symbol); ETH blue
  // and an "ETH" ticker are the fallback when the logo can't load.
  evm: { abbr: "ETH", color: "#627EEA" },
  // ADI is a first-class chain here (adi-mainnet / adi-testnet). Without an entry
  // it fell through to a hashed hue and, worse, an ADI wallet enriched as
  // eth-mainnet borrowed the ETH chip entirely. Its logo ships with the app
  // (see ./chain-logos).
  adi: { abbr: "ADI", color: "#FF7A18" },
  // Sovren (sovr-1), a Cosmos chain. Full slug as the key - the `-1` is not a
  // network suffix so it is not stripped. Brand indigo is the fallback chip
  // color behind its bundled logo (see ./chain-logos).
  "sovr-1": { abbr: "SOVR", color: "#5B4BC4" },
  sovren: { abbr: "SOVR", color: "#5B4BC4" },
};

// Curated brand color + label for the DeFi protocols enrichment records. Keyed
// by the protocol *family* - the slug with any trailing version stripped, so
// `aave_v3` and `aave_v2` share one Aave chip.
export const PROTOCOL_VISUALS: Record<
  string,
  Pick<IconVisual, "label" | "abbr" | "color">
> = {
  aave: { label: "Aave", abbr: "AAVE", color: "#B6509E" },
  uniswap: { label: "Uniswap", abbr: "UNI", color: "#FF007A" },
  compound: { label: "Compound", abbr: "COMP", color: "#00D395" },
  curve: { label: "Curve", abbr: "CRV", color: "#0E6EFD" },
  lido: { label: "Lido", abbr: "LIDO", color: "#00A3FF" },
  maker: { label: "Maker", abbr: "MKR", color: "#1AAB9B" },
  makerdao: { label: "Maker", abbr: "MKR", color: "#1AAB9B" },
  sky: { label: "Sky", abbr: "SKY", color: "#1AAB9B" },
  morpho: { label: "Morpho", abbr: "MRP", color: "#2C63FF" },
  pendle: { label: "Pendle", abbr: "PDL", color: "#33B7A0" },
  gmx: { label: "GMX", abbr: "GMX", color: "#2D42FC" },
  sushi: { label: "SushiSwap", abbr: "SUSHI", color: "#FA52A0" },
  sushiswap: { label: "SushiSwap", abbr: "SUSHI", color: "#FA52A0" },
  balancer: { label: "Balancer", abbr: "BAL", color: "#414977" },
  convex: { label: "Convex", abbr: "CVX", color: "#3A3A3A" },
  spark: { label: "Spark", abbr: "SPK", color: "#F7B32B" },
  eigenlayer: { label: "EigenLayer", abbr: "EIGN", color: "#1A0C6D" },
  rocketpool: { label: "Rocket Pool", abbr: "RPL", color: "#FF6B4A" },
  "rocket-pool": { label: "Rocket Pool", abbr: "RPL", color: "#FF6B4A" },
};

// DefiLlama protocol-icon slugs, keyed by the curated label. EigenLayer has no
// clean slug on the CDN, so it keeps its ticker chip. Same graceful-fallback
// contract as CHAIN_LOGO_SLUG.
export const PROTOCOL_LOGO_SLUG: Record<string, string> = {
  Aave: "aave",
  Uniswap: "uniswap",
  Compound: "compound",
  Curve: "curve",
  Lido: "lido",
  Maker: "makerdao",
  Sky: "sky",
  Morpho: "morpho",
  Pendle: "pendle",
  GMX: "gmx",
  SushiSwap: "sushi",
  Balancer: "balancer",
  Convex: "convex-finance",
  Spark: "spark",
  "Rocket Pool": "rocket-pool",
};
