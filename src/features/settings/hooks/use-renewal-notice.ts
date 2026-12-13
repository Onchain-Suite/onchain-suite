"use client";

import { useQuery } from "@tanstack/react-query";

import { getSelectedOrganizationId } from "@/lib/utils";

import { billingQueries, renewalService } from "@/billing";
import { useHostedRedirectMutation } from "@/settings/hooks/use-hosted-redirect-mutation";
import { currentOrigin } from "@/settings/utils/hosted-redirect";
import { renewalNotice } from "@/settings/utils/renewal-notice";

const RENEWAL_ERROR = "Couldn't start the renewal. Please try again.";

/**
 * The offer to move a renewal onto a subscription, and the action that starts
 * it. The notice is null while loading, when the workspace cannot be moved,
 * and when the read fails (an older backend has no such route, and a teammate
 * who is not the owner is refused it).
 */
export function useRenewalNotice() {
  const orgId = getSelectedOrganizationId();
  const offerQuery = useQuery({
    ...billingQueries.renewal(orgId),
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  const subscribe = useHostedRedirectMutation({
    mutationFn: () => renewalService.subscribe(currentOrigin()),
    missingUrlMessage: RENEWAL_ERROR,
    errorFallback: RENEWAL_ERROR,
  });

  return {
    notice: renewalNotice(offerQuery.data),
    isPending: subscribe.isPending,
    subscribe: subscribe.mutate,
  };
}
