import { useQueryClient } from "@tanstack/react-query";

import { billingKeys } from "@/billing";
import { accountKeys } from "@/settings/account.queries";

/**
 * Re-read the roster and the seat meter. The two are read separately, and the
 * meter is cached for a minute, so anything that changes who is in the
 * workspace refreshes both: after removing someone from a full workspace the
 * meter still read full, and kept the invite hidden with a seat free.
 */
export function useTeamInvalidate(organizationId: string | null) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: accountKeys.members(organizationId),
      }),
      queryClient.invalidateQueries({
        queryKey: billingKeys.planUsage(organizationId),
      }),
    ]);
}
