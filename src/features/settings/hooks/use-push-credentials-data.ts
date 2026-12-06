import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import { useMyOrgRole } from "@/hooks/client/use-my-org-role";
import { useStableCallback } from "@/hooks/client/use-stable-callback";

import {
  type PushCredential,
  pushCredentialsQueries,
} from "@/settings/push-credentials.service";

/** Push credentials list (OWNER/ADMIN only) plus a stable invalidator. */
export function usePushCredentialsData() {
  const { role } = useMyOrgRole();
  const canEdit = role === "OWNER" || role === "ADMIN";
  const { organizationId } = useAccountOrg();
  const queryClient = useQueryClient();
  const query = useQuery({
    ...pushCredentialsQueries.list(organizationId),
    enabled: canEdit && Boolean(organizationId),
  });

  const invalidate = useStableCallback(() =>
    queryClient
      .invalidateQueries({
        queryKey: pushCredentialsQueries.list(organizationId).queryKey,
      })
      .catch(() => undefined)
  );

  const creds = query.data ?? [];
  const apns: PushCredential | null =
    creds.find((c) => c.provider === "apns") ?? null;
  const fcm: PushCredential | null =
    creds.find((c) => c.provider === "fcm") ?? null;

  return {
    canEdit,
    orgId: organizationId ?? undefined,
    isLoading: query.isLoading,
    apns,
    fcm,
    invalidate,
  };
}
