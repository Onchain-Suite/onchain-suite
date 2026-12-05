/** "EVM", "Solana", "EVM + Solana" or "Auto / multichain" for a chain list. */
export const getChainCoverageLabel = (chains: readonly string[]): string => {
  if (chains.length === 0) return "Auto / multichain";
  const families = new Set(
    chains.map((chain) => (chain.includes("solana") ? "Solana" : "EVM"))
  );
  if (families.size === 2) return "EVM + Solana";
  return families.has("Solana") ? "Solana" : "EVM";
};
