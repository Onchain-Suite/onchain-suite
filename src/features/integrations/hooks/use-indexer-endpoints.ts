"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import { useMyOrgRole } from "@/hooks/client/use-my-org-role";

import { connectionsQueries } from "../connections.queries";
import type { IndexerProvider, IndexerStreamEndpoint } from "../contracts";
import { indexerStreamsService } from "../indexer-streams.service";
import {
  isWaitingForDelivery,
  upsertIndexerEndpoint,
} from "../utils/indexer-streams";

/** While a URL exists and nothing has arrived, look again this often so the
 *  first delivery shows without a reload. */
const WAITING_POLL_MS = 15_000;

type Endpoints = IndexerStreamEndpoint[] | null;

/** What saving (or, with `secret: null`, clearing) a signing secret takes. */
export interface SaveIndexerSecretVars {
  provider: IndexerProvider;
  secret: string | null;
}

export interface UseIndexerEndpointsOptions {
  /** Look again while a URL waits for its first delivery (the open dialog). */
  poll?: boolean;
}

/**
 * The workspace's indexer stream URLs. OWNER/ADMIN only, so for other roles
 * this does not fetch. `poll` (the open dialog) looks again while a URL waits
 * for its first delivery. Every mutation writes the server's answer straight
 * into the read's cache, so nothing refetches.
 */
export function useIndexerEndpoints({
  poll = false,
}: UseIndexerEndpointsOptions = {}) {
  const { organizationId } = useAccountOrg();
  const { role, loading: roleLoading } = useMyOrgRole();
  const canManage = role === "OWNER" || role === "ADMIN";
  const qc = useQueryClient();
  const opts = connectionsQueries.indexerEndpoints(organizationId);
  const orgId = organizationId ?? undefined;

  const query = useQuery({
    ...opts,
    enabled: canManage && Boolean(organizationId),
    refetchInterval: (q) =>
      poll && q.state.data?.some(isWaitingForDelivery)
        ? WAITING_POLL_MS
        : false,
  });

  const put = (next: IndexerStreamEndpoint) =>
    qc.setQueryData<Endpoints>(opts.queryKey, (list) =>
      upsertIndexerEndpoint(list, next)
    );

  const create = useMutation({
    mutationFn: (provider: IndexerProvider) =>
      indexerStreamsService.create(provider, orgId),
    onSuccess: put,
  });

  const saveSecret = useMutation({
    mutationFn: (vars: SaveIndexerSecretVars) =>
      indexerStreamsService.setSigningSecret(vars.provider, vars.secret, orgId),
    onSuccess: put,
  });

  const rotate = useMutation({
    mutationFn: (provider: IndexerProvider) =>
      indexerStreamsService.rotate(provider, orgId),
    onSuccess: put,
  });

  const remove = useMutation({
    mutationFn: async (provider: IndexerProvider) => {
      await indexerStreamsService.remove(provider, orgId);
      return provider;
    },
    onSuccess: (provider) =>
      qc.setQueryData<Endpoints>(opts.queryKey, (list) =>
        (list ?? []).filter((e) => e.provider !== provider)
      ),
  });

  return {
    /** Undefined while loading or not allowed; null when not deployed. */
    endpoints: query.data,
    isLoading: roleLoading || (canManage && query.isLoading),
    error: query.error,
    canManage,
    create,
    saveSecret,
    rotate,
    remove,
  };
}
