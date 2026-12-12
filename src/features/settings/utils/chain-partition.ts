import type { SupportedChain } from "@/settings/types/project-settings";

export interface ChainGroups {
  mainnet: SupportedChain[];
  testnet: SupportedChain[];
}

/** Split the supported chains into mainnets and testnets, keeping the order. */
export function partitionChains(chains: SupportedChain[]): ChainGroups {
  return {
    mainnet: chains.filter((chain) => !chain.testnet),
    testnet: chains.filter((chain) => chain.testnet),
  };
}
