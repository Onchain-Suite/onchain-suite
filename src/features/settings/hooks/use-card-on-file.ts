"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { billingQueries, billingService } from "@/billing";
import { BILLING_TAB_HREF } from "@/settings/constants/billing";
import { CARD_POLL_INTERVAL_MS } from "@/settings/constants/card-on-file";
import { useCardReturnNotice } from "@/settings/hooks/use-card-return-notice";
import { useCardSaveWatch } from "@/settings/hooks/use-card-save-watch";
import { useHostedRedirectMutation } from "@/settings/hooks/use-hosted-redirect-mutation";
import { cardOnFileView } from "@/settings/utils/card-on-file-view";
import { currentOrigin } from "@/settings/utils/hosted-redirect";

/**
 * The org's card on file and the action beside it.
 *
 * On return from Stripe's hosted page (`?card=added`) the webhook that writes
 * the card can land a beat after the redirect, so a single fetch may still read
 * "no card": the read repeats briefly until it appears.
 *
 * The action is Add / Update (our hosted card page) or, for a card that is a
 * subscription's, Stripe's billing portal, the only place it can be changed.
 */
export function useCardOnFile() {
  const searchParams = useSearchParams();
  const returnedCard = searchParams?.get("card") ?? null;
  const [waiting, setWaiting] = useState(returnedCard === "added");
  const stopWaiting = useCallback(() => setWaiting(false), []);

  const query = useQuery({
    ...billingQueries.cardOnFile(),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
    refetchInterval: waiting ? CARD_POLL_INTERVAL_MS : false,
  });

  const view = cardOnFileView(query.data);
  // The save flow is finished when a card saved with us appears. A
  // subscription's card was there all along and proves nothing.
  const hasCard = view.savedWithUs;

  useCardReturnNotice(returnedCard);
  useCardSaveWatch({ waiting, hasCard, stopWaiting });

  const setup = useHostedRedirectMutation({
    // Hand off to Stripe's hosted setup page; on success their webhook stores
    // the CardOnFile and the user is returned to the app.
    mutationFn: () => {
      const origin = currentOrigin();
      return billingService.startCardSetup({
        successUrl: `${origin}${BILLING_TAB_HREF}&card=added`,
        cancelUrl: `${origin}${BILLING_TAB_HREF}&card=cancelled`,
      });
    },
    missingUrlMessage:
      "Couldn't start card setup - the hosted setup URL wasn't returned. Check that the backend returns a hosted page URL for the card-save flow.",
    errorFallback: "Couldn't start card setup.",
  });
  // The subscription's card lives in Stripe; so does the page that changes it.
  const portal = useHostedRedirectMutation({
    mutationFn: () => billingService.billingPortal(),
    missingUrlMessage: "Couldn't open Stripe billing. Please try again.",
    errorFallback: "Couldn't open Stripe billing.",
  });
  const action = view.action === "portal" ? portal : setup;
  const { mutate } = action;
  // No arguments: a click event must not be taken for the mutation's variables.
  const runAction = useCallback(() => mutate(), [mutate]);

  return {
    view,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    isSaving: waiting && !hasCard,
    actionPending: action.isPending,
    runAction,
  };
}
