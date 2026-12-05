"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { DEFAULT_MCP_CHAINS } from "@/features/intelligence/constants/query";
import { intelligenceService } from "@/features/intelligence/intelligence.service";
import type {
  QueryScope,
  SuggestionSector,
} from "@/features/intelligence/types/query";

/**
 * The protocol / chain / sector scope for agent runs and SQL suggestions.
 * Today the selectors are fixed (no UI changes them); the protocol list is
 * still fetched so a selected protocol's contracts reach the request.
 */
export interface UseProtocolScopeResult {
  scope: QueryScope;
  /** "EVM", "Solana", "EVM + Solana" or "Auto / multichain". */
  chainCoverageLabel: string;
}

export function useProtocolScope(): UseProtocolScopeResult {
  const [protocolSearch] = useState("");
  const [selectedProtocolId] = useState("");
  const [selectedSector] = useState<SuggestionSector>("general");
  const [selectedChains] = useState<string[]>([...DEFAULT_MCP_CHAINS]);
  const normalizedProtocolSearch = protocolSearch.trim();
  const [primaryChain] = selectedChains;

  const protocolsQuery = useQuery({
    queryKey: [
      "intelligence",
      "query",
      "protocols",
      {
        search: normalizedProtocolSearch,
        sector: selectedSector,
        chains: selectedChains,
      },
    ],
    queryFn: () =>
      intelligenceService.listQueryProtocols({
        search:
          normalizedProtocolSearch.length > 0
            ? normalizedProtocolSearch
            : undefined,
        sector: selectedSector === "general" ? undefined : selectedSector,
        chain: selectedChains.length === 1 ? primaryChain : undefined,
      }),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const items = protocolsQuery.data?.items;
  const selectedProtocol = useMemo(
    () => (items ?? []).find((protocol) => protocol.id === selectedProtocolId),
    [items, selectedProtocolId]
  );
  const protocolName = selectedProtocol?.name;
  const addresses = selectedProtocol?.contractAddresses;

  const scope = useMemo<QueryScope>(
    () => ({
      protocolName,
      contractAddresses:
        Array.isArray(addresses) && addresses.length > 0
          ? addresses
          : undefined,
      chains: selectedChains,
      primaryChain,
      sector: selectedSector,
    }),
    [protocolName, addresses, selectedChains, primaryChain, selectedSector]
  );

  const chainCoverageLabel = useMemo(() => {
    if (selectedChains.length === 0) return "Auto / multichain";
    const families = new Set(
      selectedChains.map((chain) =>
        chain.includes("solana") ? "Solana" : "EVM"
      )
    );
    if (families.size === 2) return "EVM + Solana";
    return families.has("Solana") ? "Solana" : "EVM";
  }, [selectedChains]);

  return { scope, chainCoverageLabel };
}
