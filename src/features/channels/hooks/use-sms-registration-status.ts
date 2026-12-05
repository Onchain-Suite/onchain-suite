import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import type { SmsA2pStatus } from "@/integrations";
import { CONNECTIONS_PREFIX, connectionsService } from "@/integrations";

export const smsA2pKeys = {
  status: (orgId: string | null) =>
    [...CONNECTIONS_PREFIX, "sms", "a2p", orgId] as const,
};

export const smsA2pQueries = {
  status: (orgId: string | null) =>
    queryOptions({
      queryKey: smsA2pKeys.status(orgId),
      enabled: Boolean(orgId),
      retry: false,
      staleTime: 60_000,
      queryFn: () => connectionsService.smsA2pStatus(orgId ?? undefined),
    }),
};

/** The registration status for the workspace, plus the "check now" mutation. */
export function useSmsRegistrationStatus() {
  const { organizationId } = useAccountOrg();
  const qc = useQueryClient();

  const status = useQuery(smsA2pQueries.status(organizationId));

  const setStatus = (next: SmsA2pStatus) =>
    qc.setQueryData(smsA2pQueries.status(organizationId).queryKey, next);

  const refresh = useMutation({
    mutationFn: () =>
      connectionsService.smsA2pRefresh(organizationId ?? undefined),
    onSuccess: setStatus,
    onError: (e) =>
      toast.error(e instanceof Error ? e.message : "Couldn't check now."),
  });

  return { organizationId, status: status.data, setStatus, refresh };
}
