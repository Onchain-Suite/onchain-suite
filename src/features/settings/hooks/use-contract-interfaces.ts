import { useQueries } from "@tanstack/react-query";
import { useMemo } from "react";

import { automationBuilderQueries } from "@/automation";
import type { ProjectSettingsAddressRow } from "@/settings/types/project-settings";
import {
  lookupableContracts,
  submittedInterfaces,
} from "@/settings/utils/contract-rows";

const LOOKUP_STALE_MS = 5 * 60 * 1000;

/**
 * Which contract addresses already have an ABI submitted, as address to event
 * count. One indexed lookup per contract, cached for the session: the row has
 * to show whether an address is already covered, and the alternative is
 * pasting again to find out, which is also how a good ABI gets overwritten by
 * a worse one. A failed lookup reads as "not submitted".
 */
export function useContractInterfaces(
  organizationId: string | null,
  contracts: ProjectSettingsAddressRow[] | undefined
): Map<string, number> {
  const rows = useMemo(() => lookupableContracts(contracts), [contracts]);
  const results = useQueries({
    queries: rows.map((row) => ({
      ...automationBuilderQueries.contractInterface(
        row.chain ?? "",
        row.address,
        organizationId ?? undefined
      ),
      staleTime: LOOKUP_STALE_MS,
      retry: false,
    })),
  });
  return useMemo(() => submittedInterfaces(rows, results), [rows, results]);
}
