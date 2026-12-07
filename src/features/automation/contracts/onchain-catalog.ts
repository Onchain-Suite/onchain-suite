export type OnchainCatalogDefinition = {
  id: string;
  label: string;
  description?: string;
  chainFamily: string;
  standard?: string;
  eventName?: string;
  topic0?: string;
  topic0s?: string[];
  aliases?: string[];
  programIds?: string[];
  instructionNames?: string[];
  categories?: string[];
  defaultConfig?: Record<string, unknown>;
};

export type OnchainCatalogResponse = {
  source: string;
  /** All supported networks from the backend registry - the chain picker's
   *  source of truth. `slug` is the stored value (the runtime resolves it).
   *  `testnet` lets the picker group mainnets and testnets separately. */
  chains?: {
    slug: string;
    label: string;
    family: string;
    testnet?: boolean;
  }[];
  chainFamilies: { id: string; label: string; chains: string[] }[];
  definitions: OnchainCatalogDefinition[];
};
