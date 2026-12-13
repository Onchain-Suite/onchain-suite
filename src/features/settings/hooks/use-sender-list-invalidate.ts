import { useQueryClient } from "@tanstack/react-query";

import { senderIdentitiesQueries } from "@/settings/sender-identities.service";

/** Re-read the sender list of one organization. */
export function useSenderListInvalidate(organizationId: string | null) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({
      queryKey: senderIdentitiesQueries.list(organizationId).queryKey,
    });
}
