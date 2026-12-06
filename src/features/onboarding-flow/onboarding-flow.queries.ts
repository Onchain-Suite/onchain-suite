import { queryOptions } from "@tanstack/react-query";

import { chainsService } from "./chains.service";
import { onboardingService } from "./onboarding.service";

/** Every key sits under a registered domain, shapes unchanged from the inline literals. */
export const onboardingFlowKeys = {
  supportedChains: () => ["chains", "supported"] as const,
  resolveContract: (
    address: string | null,
    chain: string | null | undefined,
    preferred: readonly string[]
  ) =>
    [
      "onboarding",
      "resolve-contract",
      address,
      chain,
      preferred.join(","),
    ] as const,
};

export interface ResolveContractQueryInput {
  /** The debounced address; `null` or empty keeps the query disabled. */
  address: string | null;
  chain: string | null | undefined;
  preferred: readonly string[];
}

export const onboardingFlowQueries = {
  supportedChains: () =>
    queryOptions({
      queryKey: onboardingFlowKeys.supportedChains(),
      queryFn: () => chainsService.listSupported(),
      staleTime: 60 * 60 * 1000,
      retry: false,
    }),

  resolveContract: ({ address, chain, preferred }: ResolveContractQueryInput) =>
    queryOptions({
      queryKey: onboardingFlowKeys.resolveContract(address, chain, preferred),
      queryFn: ({ signal }) =>
        onboardingService.resolveContract(
          {
            address: address as string,
            ...(chain ? { chain } : { chains: [...preferred] }),
          },
          { signal }
        ),
      enabled: Boolean(address),
      retry: false,
      staleTime: 5 * 60 * 1000,
    }),
};
