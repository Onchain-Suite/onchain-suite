"use client";

import { useQuery } from "@tanstack/react-query";

import { getSelectedOrganizationId } from "@/lib/utils";

import { billingQueries } from "@/billing";
import { usablePricedUsage } from "@/settings/utils/priced-usage";

/**
 * The org's priced usage for the current period. `data` is undefined while it
 * loads, on a failed read and on a payload that is not the shape the breakdown
 * renders.
 */
export function usePricedUsage() {
  const orgId = getSelectedOrganizationId();
  const query = useQuery({
    ...billingQueries.pricedUsage(orgId),
    staleTime: 60_000,
  });
  return { data: usablePricedUsage(query.data), isLoading: query.isLoading };
}
