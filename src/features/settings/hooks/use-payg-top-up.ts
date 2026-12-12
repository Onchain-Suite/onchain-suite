"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";
import { getSelectedOrganizationId } from "@/lib/utils";

import { billingService, openCheckoutInNewTab } from "@/billing";
import { TOP_UP_DEFAULT_AMOUNT } from "@/settings/constants/payg-wallet";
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
 * is one click from being funded. The effect syncs the dialog with the URL.
 */
export function usePaygTopUp(): PaygTopUpState {
  const orgId = getSelectedOrganizationId();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(TOP_UP_DEFAULT_AMOUNT);
  // A plain flag, not a mutation: it must be set in the click's own batch so a
  // double click cannot charge twice.
  const [isStarting, setIsStarting] = useState(false);

  useEffect(() => {
    const prefilled = topUpAmountFromParam(searchParams?.get("topup"));
    if (prefilled === null) return;
    setAmount(prefilled);
    setOpen(true);
  }, [searchParams]);

  const startCheckout = async (organizationId: string, amountUsd: number) => {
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
      setIsStarting(false);
    }
  };

  const submit = useStableCallback(() => {
    const amountUsd = parseTopUpAmount(amount);
    if (amountUsd === null) {
      toast.error("Enter an amount between $10 and $1,000");
      return;
    }
    if (!orgId) return;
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
