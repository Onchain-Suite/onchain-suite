"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { connectionsQueries } from "../connections.queries";
import type { IdentityWebhook } from "../contracts";
import { identityWebhooksService } from "../identity-webhooks.service";
import { identityWebhookState } from "../utils/identity-webhooks";

/** While a secret is saved and nothing has arrived, look again this often so
 *  the first event shows without a reload. */
const WAITING_POLL_MS = 15_000;

/**
 * One connector's live-updates webhook: read it, save the signing secret,
 * remove it. `enabled` gates the read (connected, OWNER/ADMIN). A saved
 * secret writes the server's answer straight into the cache; a removal
 * refetches only this connector's webhook.
 */
export function useIdentityWebhook(connector: string, enabled: boolean) {
  const { organizationId } = useAccountOrg();
  const qc = useQueryClient();
  const opts = connectionsQueries.identityWebhook(organizationId, connector);
  const orgId = organizationId ?? undefined;

  const query = useQuery({
    ...opts,
    enabled: enabled && Boolean(organizationId),
    refetchInterval: (q) =>
      identityWebhookState(q.state.data) === "waiting"
        ? WAITING_POLL_MS
        : false,
  });

  const save = useMutation({
    mutationFn: (signingSecret: string) =>
      identityWebhooksService.saveSecret(connector, { signingSecret }, orgId),
    onSuccess: (webhook) =>
      qc.setQueryData<IdentityWebhook | null>(opts.queryKey, webhook),
  });

  const remove = useMutation({
    mutationFn: () => identityWebhooksService.remove(connector, orgId),
    onSuccess: () => qc.invalidateQueries({ queryKey: opts.queryKey }),
  });

  return {
    webhook: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error,
    save,
    remove,
  };
}
