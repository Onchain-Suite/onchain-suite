"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { connectionsQueries } from "../connections.queries";
import type { Ga4ServiceAccount } from "../contracts";
import { ga4Service } from "../ga4.service";

/**
 * The workspace's GA4 service account for the connect form. The read never
 * creates it; `provision` does (the "Get your access email" click) and writes
 * the server's answer straight into the read's cache, so nothing refetches.
 * OWNER/ADMIN only: the read waits for an org.
 */
export function useGa4ServiceAccount(orgId: string | null) {
  const qc = useQueryClient();
  const opts = connectionsQueries.ga4ServiceAccount(orgId);

  const account = useQuery({ ...opts, enabled: Boolean(orgId) });

  const provision = useMutation({
    mutationFn: () => ga4Service.provisionServiceAccount(orgId ?? undefined),
    onSuccess: (next) =>
      qc.setQueryData<Ga4ServiceAccount>(opts.queryKey, next),
  });

  return { account, provision };
}
