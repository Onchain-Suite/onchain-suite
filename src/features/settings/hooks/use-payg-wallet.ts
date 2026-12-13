"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { getSelectedOrganizationId } from "@/lib/utils";

import { billingQueries } from "@/billing";
import { paygWalletView } from "@/settings/utils/payg-wallet";

/**
 * The org's prepaid usage wallet. Loading and error are distinct from "no
 * wallet" (`view` null): an org that must top up should see a skeleton or a
 * retry, never a silent blank.
 */
export function usePaygWallet() {
  const orgId = getSelectedOrganizationId();
  const query = useQuery({
    ...billingQueries.paygWallet(orgId),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });
  const wallet = query.data;
  const view = useMemo(
    () => (wallet ? paygWalletView(wallet) : null),
    [wallet]
  );

  return {
    isLoading: query.isLoading,
    isError: query.isError,
    isFetching: query.isFetching,
    refetch: query.refetch,
    view,
  };
}
