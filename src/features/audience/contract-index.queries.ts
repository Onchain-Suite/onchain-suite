import { queryOptions } from "@tanstack/react-query";

import { contractIndexService } from "./contract-index.service";
import type { ContractIndexView } from "./contracts";
import { isIndexMoving } from "./utils/contract-index";

/** While any index is still reading history, re-read the list this often. */
export const CONTRACT_INDEX_POLL_MS = 5_000;
const CHAINS_STALE_MS = 60 * 60 * 1000;
const LOOKUP_STALE_MS = 10 * 60 * 1000;

export const contractIndexKeys = {
  all: ["contracts"] as const,
  chains: (orgId: string | null) =>
    [...contractIndexKeys.all, "explorer", "chains", orgId] as const,
  lookup: (orgId: string | null, chain: string, address: string) =>
    [
      ...contractIndexKeys.all,
      "explorer",
      "lookup",
      orgId,
      { chain, address: address.toLowerCase() },
    ] as const,
  indexes: (orgId: string | null) =>
    [...contractIndexKeys.all, "indexes", orgId] as const,
};

/** Poll only while something is pending or backfilling; idle lists stay quiet. */
export const indexesRefetchInterval = (
  indexes: ContractIndexView[] | undefined
): number | false =>
  indexes?.some((index) => isIndexMoving(index.phase))
    ? CONTRACT_INDEX_POLL_MS
    : false;

export const contractIndexQueries = {
  chains: (orgId: string | null) =>
    queryOptions({
      queryKey: contractIndexKeys.chains(orgId),
      queryFn: () => contractIndexService.chains(orgId ?? undefined),
      staleTime: CHAINS_STALE_MS,
    }),

  /**
   * React Query aborts the request through `signal` when the key changes, so a
   * new address cancels the lookup for the old one. A miss (404, unverified)
   * is an answer, not a fault: no retry.
   */
  lookup: (orgId: string | null, chain: string, address: string) =>
    queryOptions({
      queryKey: contractIndexKeys.lookup(orgId, chain, address),
      queryFn: ({ signal }) =>
        contractIndexService.lookup(chain, address, signal, orgId ?? undefined),
      staleTime: LOOKUP_STALE_MS,
      retry: false,
    }),

  indexes: (orgId: string | null) =>
    queryOptions({
      queryKey: contractIndexKeys.indexes(orgId),
      queryFn: () => contractIndexService.list(orgId ?? undefined),
      refetchInterval: (query) => indexesRefetchInterval(query.state.data),
    }),
};
