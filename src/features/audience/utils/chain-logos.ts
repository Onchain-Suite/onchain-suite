// Where a chain chip's logo comes from, tried in order; IconChip walks the list
// and falls back to the inline coloured ticker once every source has failed.
//   1. Shipped with the app under public/onchain/chains/. Every chain we
//      support has one, so the common case makes no external request at all.
//   2. DefiLlama's public icon CDN, for the chains it covers: a backup should a
//      bundled file ever go missing.
//   3. Our Cloudinary cloud (`dwnkqkx8q`) at onchain/chains/<slug>.svg, for a
//      chain we have no bundled logo for yet. Uploading that file is all it
//      takes; until then it 404s and the chip shows the ticker.

const CLOUDINARY = "https://res.cloudinary.com/dwnkqkx8q/image/upload";
const LLAMA = "https://icons.llamao.fi/icons/chains";

interface ChainLogoSource {
  local?: string;
  llama?: string;
}

/**
 * Per display label (resolveChainLabel's output): the bundled file and the
 * DefiLlama slug. Bundled logos are 48px WebP copies of DefiLlama's icons,
 * except ADI and Sovren, which DefiLlama does not carry.
 */
const CHAIN_LOGOS: Record<string, ChainLogoSource> = {
  Ethereum: { local: "ethereum.webp", llama: "ethereum" },
  // The EVM family borrows the Ethereum mark (the universal EVM symbol).
  EVM: { local: "ethereum.webp", llama: "ethereum" },
  Base: { local: "base.webp", llama: "base" },
  Arbitrum: { local: "arbitrum.webp", llama: "arbitrum" },
  Optimism: { local: "optimism.webp", llama: "optimism" },
  Polygon: { local: "polygon.webp", llama: "polygon" },
  "BNB Chain": { local: "bnb.webp", llama: "binance" },
  Avalanche: { local: "avalanche.webp", llama: "avalanche" },
  Solana: { local: "solana.webp", llama: "solana" },
  zkSync: { local: "zksync.webp", llama: "zksync%20era" },
  Celo: { local: "celo.webp", llama: "celo" },
  Sei: { local: "sei.webp", llama: "sei" },
  Hyperliquid: { local: "hyperliquid.webp", llama: "hyperliquid" },
  Monad: { local: "monad.webp", llama: "monad" },
  Robinhood: { local: "robinhood.webp", llama: "robinhood" },
  ADI: { local: "adi.svg" },
  // Sovren (sovr-1), a Cosmos chain: its hexagon-grid brand mark.
  Sovren: { local: "sovren.png" },
};

// Cloudinary filename (public_id under onchain/chains/) where lowercasing the
// label is not enough.
const CLOUDINARY_SLUG: Record<string, string> = {
  "BNB Chain": "bnb",
  EVM: "ethereum",
};

export function chainCloudinarySlug(label: string): string {
  return (
    CLOUDINARY_SLUG[label] ?? label.toLowerCase().replace(/[^a-z0-9]+/g, "-")
  );
}

/**
 * Ordered logo sources for a chain by its resolved label. Exported so the
 * Tokens column can fall a logo-less token back to its chain icon.
 */
export function chainLogoUrls(label: string): string[] {
  const logo = CHAIN_LOGOS[label];
  const urls: string[] = [];
  if (logo?.local) urls.push(`/onchain/chains/${logo.local}`);
  if (logo?.llama) urls.push(`${LLAMA}/rsz_${logo.llama}?w=48&h=48`);
  urls.push(`${CLOUDINARY}/onchain/chains/${chainCloudinarySlug(label)}.svg`);
  return urls;
}
