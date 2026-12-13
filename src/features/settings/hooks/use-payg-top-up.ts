"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";
import { getSelectedOrganizationId } from "@/lib/utils";

import { billingService, openCheckoutInNewTab } from "@/billing";
import {
  TOP_UP_AMOUNT_ERROR,
  TOP_UP_DEFAULT_AMOUNT,
  TOP_UP_NO_ORG_ERROR,
} from "@/settings/constants/payg-wallet";
import {
  parseTopUpAmount,
  topUpAmountFromParam,
} from "@/settings/utils/payg-wallet";

export interface PaygTopUpState {
  open: boolean;
  setOpen: (open: boolean) => void;
  openDialog: () => void;
  /** The text of the amount field. */
  amount: string;
  setAmount: (amount: string) => void;
  isStarting: boolean;
  submit: () => void;
}

/**
 * The top-up dialog: open state, the amount, and the crypto checkout it starts.
 *
 * Deep link from the import gate: `/settings?tab=billing&topup=<shortfall>`
 * opens the dialog prefilled with at least the shortfall, so a blocked import
 * is one click from being funded. Each distinct `topup` value is applied once:
 * a later URL change that keeps the same value (another param, a re-render with
 * a new `searchParams` object) must not reopen the dialog or reset what the
 * person typed. Removing the parameter makes the next one apply afresh.
 */
export function usePaygTopUp(): PaygTopUpState {
  const orgId = getSelectedOrganizationId();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(TOP_UP_DEFAULT_AMOUNT);
  const [isStarting, setIsStarting] = useState(false);
  // Read synchronously by submit: state would still be false for a second
  // call made before the re-render, so a double click could charge twice.
  const inFlight = useRef(false);

  const topup = searchParams?.get("topup") ?? null;
  const appliedTopup = useRef<string | null>(null);

  useEffect(() => {
    if (topup === appliedTopup.current) return;
    appliedTopup.current = topup;
    const prefilled = topUpAmountFromParam(topup);
    if (prefilled === null) return;
    setAmount(prefilled);
    setOpen(true);
  }, [topup]);

  const startCheckout = async (organizationId: string, amountUsd: number) => {
    inFlight.current = true;
    setIsStarting(true);
    try {
      const response = await billingService.checkoutCredits(
        { organizationId, amountUsd },
        { orgId: organizationId }
      );
      const paymentUrl =
        typeof response.paymentUrl === "string" ? response.paymentUrl : "";
      if (!paymentUrl) {
        toast.error("Checkout could not be started. Please try again.");
        return;
      }
      if (!openCheckoutInNewTab(paymentUrl)) {
        window.location.assign(paymentUrl);
      }
      setOpen(false);
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Checkout could not be started."
      );
    } finally {
      inFlight.current = false;
      setIsStarting(false);
    }
  };

  const submit = useStableCallback(() => {
    if (inFlight.current) return;
    const amountUsd = parseTopUpAmount(amount);
    if (amountUsd === null) {
      // An out-of-range number is put into range, as the deep link does; a
      // blank or unreadable one is left for the person to fix.
      const clamped = topUpAmountFromParam(amount.trim());
      if (clamped !== null) setAmount(clamped);
      toast.error(TOP_UP_AMOUNT_ERROR);
      return;
    }
    if (!orgId) {
      toast.error(TOP_UP_NO_ORG_ERROR);
      return;
    }
    startCheckout(orgId, amountUsd);
  });
  const openDialog = useCallback(() => setOpen(true), []);

  return {
    open,
    setOpen,
    openDialog,
    amount,
    setAmount,
    isStarting,
    submit,
  };
}
