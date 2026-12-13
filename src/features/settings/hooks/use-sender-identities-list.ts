import { useQuery } from "@tanstack/react-query";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import type { Pagination } from "@/hooks/client/use-pagination";
import { usePagination } from "@/hooks/client/use-pagination";

import { ROSTER_PER_PAGE } from "@/settings/constants/account-roster";
import type { SenderIdentity } from "@/settings/contracts";
import { senderIdentitiesQueries } from "@/settings/sender-identities.service";

const NO_SENDERS: SenderIdentity[] = [];

export interface SenderIdentitiesList {
  organizationId: string | null;
  isLoading: boolean;
  /** The read failed: the empty `senders` is not "no senders". */
  isError: boolean;
  /** Read the list again after a failure. */
  retry: () => void;
  /** Every sender (empty while loading or when the read failed). */
  senders: SenderIdentity[];
  pager: Pagination<SenderIdentity>;
}

/** The org's sender addresses, five to a page. */
export function useSenderIdentitiesList(): SenderIdentitiesList {
  const { organizationId } = useAccountOrg();
  const sendersQuery = useQuery({
    ...senderIdentitiesQueries.list(organizationId),
    enabled: Boolean(organizationId),
  });
  const senders = sendersQuery.data ?? NO_SENDERS;
  const pager = usePagination(senders, ROSTER_PER_PAGE);
  return {
    organizationId,
    isLoading: sendersQuery.isLoading,
    isError: sendersQuery.isError,
    retry: () => {
      sendersQuery.refetch();
    },
    senders,
    pager,
  };
}
