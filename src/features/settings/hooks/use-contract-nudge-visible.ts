"use client";

import { useQuery } from "@tanstack/react-query";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import {
  projectSettingsQueries,
  projectSettingsSelectors,
} from "../project-settings.service";

/**
 * Whether to show the "add a contract" nudge. Self-fetches by default (its
 * own cache key); when the host already knows (`hasContracts` is a boolean)
 * the request is skipped. Never nags while loading or once a contract exists.
 */
export function useContractNudgeVisible(hasContracts?: boolean): boolean {
  const provided = typeof hasContracts === "boolean";
  const { organizationId } = useAccountOrg();

  const query = useQuery({
    ...projectSettingsQueries.detail(organizationId),
    enabled: !provided && Boolean(organizationId),
    select: projectSettingsSelectors.hasContracts,
  });

  const resolvedHasContracts = provided ? hasContracts : query.data === true;
  const loading = provided ? false : query.isLoading;
  return !loading && !resolvedHasContracts;
}
