import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { projectSettingsQueries } from "@/settings/project-settings.service";
import type { SupportedChain } from "@/settings/types/project-settings";
import { chainLabelLookup } from "@/settings/utils/chain-label";

const NO_CHAINS: SupportedChain[] = [];

export interface SupportedChains {
  /** Empty while loading and when the read failed. */
  chains: SupportedChain[];
  /** A slug's display label; an unknown slug reads as itself. */
  chainLabel: (slug?: string) => string;
}

/** The chains the project settings pickers offer, and their labels. */
export function useSupportedChains(): SupportedChains {
  const { organizationId } = useAccountOrg();
  const chainsQuery = useQuery({
    ...projectSettingsQueries.supportedChains(organizationId),
    enabled: Boolean(organizationId),
  });
  const chains = chainsQuery.data ?? NO_CHAINS;
  const chainLabel = useMemo(() => chainLabelLookup(chains), [chains]);
  return { chains, chainLabel };
}
