"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { commerceService } from "../commerce.service";
import { connectionsKeys } from "../connections.queries";
import type {
  CommerceProvider,
  CommerceSettings,
  CommerceStatus,
  WooKeysBody,
} from "../contracts";
import type { ImportConsentDeclaration } from "@/audience";

export const commerceKeys = {
  all: (provider: CommerceProvider) =>
    ["integrations", "commerce", provider] as const,
  status: (orgId: string | null, provider: CommerceProvider) =>
    ["integrations", "commerce", provider, "status", orgId] as const,
  settings: (orgId: string | null, provider: CommerceProvider) =>
    ["integrations", "commerce", provider, "settings", orgId] as const,
};

/** While a sync runs, its counts move: read the status every 5 seconds. */
const SYNC_POLL_MS = 5_000;

/** A store's status, read again every few seconds only while it syncs. */
export function useCommerceStatus(provider: CommerceProvider) {
  const { organizationId } = useAccountOrg();
  return useQuery({
    queryKey: commerceKeys.status(organizationId, provider),
    queryFn: ({ signal }) =>
      commerceService.status(provider, signal, organizationId ?? undefined),
    enabled: Boolean(organizationId),
    refetchInterval: (q) =>
      q.state.data?.sync.state === "backfilling" ? SYNC_POLL_MS : false,
  });
}

export function useCommerceSettings(
  provider: CommerceProvider,
  enabled: boolean
) {
  const { organizationId } = useAccountOrg();
  return useQuery({
    queryKey: commerceKeys.settings(organizationId, provider),
    queryFn: ({ signal }) =>
      commerceService.settings(provider, signal, organizationId ?? undefined),
    enabled: enabled && Boolean(organizationId),
  });
}

/** Every write for one store. Each one that answers a status writes it into
 *  the cache, so the panel moves at once; the rest re-read it. */
export function useCommerceMutations(provider: CommerceProvider) {
  const qc = useQueryClient();
  const { organizationId } = useAccountOrg();
  const orgId = organizationId ?? undefined;
  const statusKey = commerceKeys.status(organizationId, provider);
  const put = (s: CommerceStatus) => qc.setQueryData(statusKey, s);
  const reread = () => qc.invalidateQueries({ queryKey: statusKey });

  return {
    saveSettings: useMutation({
      mutationFn: (body: CommerceSettings) =>
        commerceService.saveSettings(provider, body, orgId),
      onSuccess: (s) =>
        qc.setQueryData(commerceKeys.settings(organizationId, provider), s),
    }),
    sync: useMutation({
      mutationFn: () => commerceService.sync(provider, orgId),
      onSettled: reread,
    }),
    pause: useMutation({
      mutationFn: () => commerceService.pause(provider, orgId),
      onSuccess: put,
    }),
    resume: useMutation({
      mutationFn: () => commerceService.resume(provider, orgId),
      onSuccess: put,
    }),
    wooKeys: useMutation({
      mutationFn: (body: WooKeysBody) => commerceService.wooKeys(body, orgId),
      onSuccess: (s) => {
        put(s);
        qc.invalidateQueries({ queryKey: connectionsKeys.all });
      },
    }),
    declareConsent: useMutation({
      mutationFn: (consent: ImportConsentDeclaration) =>
        commerceService.declareWooConsent(consent, orgId),
      onSettled: reread,
    }),
    disconnect: useMutation({
      mutationFn: () => commerceService.disconnect(provider, orgId),
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: commerceKeys.all(provider) });
        qc.invalidateQueries({ queryKey: connectionsKeys.all });
      },
    }),
  };
}
