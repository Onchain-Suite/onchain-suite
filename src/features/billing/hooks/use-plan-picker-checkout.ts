"use client";

import posthog from "posthog-js";
import { useState } from "react";
import { toast } from "sonner";

import { getSelectedOrganizationId } from "@/lib/utils";

import { billingService } from "../billing.service";
import { followCheckout, startPlanCheckout } from "../checkout";
import { CRYPTO_CHECKOUT_ENABLED } from "../constants/plan-picker";
import type { LineQuote } from "../contracts";
import type { PaymentMethod, PlanSelection } from "../types/plan-picker";

interface UsePlanPickerCheckoutParams {
  selection: PlanSelection;
  isEmptySuite: boolean;
  quote: LineQuote | undefined;
  paymentMethod: PaymentMethod;
  units: number;
  extraSeats: number;
  /** The submit button is not actionable (current plan, blocked, ...). */
  disabled: boolean;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  onCompleted?: (planSlug: string) => void;
}

interface UsePlanPickerCheckoutResult {
  isSubmitting: boolean;
  handleContinue: () => Promise<void>;
}

/** Starts PAYG or launches checkout for the picker's current choice. */
export function usePlanPickerCheckout(
  params: UsePlanPickerCheckoutParams
): UsePlanPickerCheckoutResult {
  const {
    selection,
    isEmptySuite,
    quote,
    paymentMethod,
    units,
    extraSeats,
    disabled,
    onPaymentMethodChange,
    onCompleted,
  } = params;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleContinue = async () => {
    if (isSubmitting || disabled) return;
    setIsSubmitting(true);
    try {
      const orgId = getSelectedOrganizationId();
      if (selection === "payg" || isEmptySuite) {
        if (orgId) {
          await billingService
            .startPayg(orgId, { orgId })
            .catch(() => undefined);
        }
        toast.success("Pay-as-you-go is active.");
        onCompleted?.("payg");
        return;
      }
      const planRef = selection === "send" ? "send" : (quote?.plan ?? "launch");
      const checkout = await startPlanCheckout(planRef, undefined, {
        paymentMethod,
        contacts: units,
        extraSeats,
      });
      if (!checkout?.paymentUrl) {
        toast.error("Checkout did not return a payment link. Try again.");
        return;
      }
      posthog.capture("checkout_started", {
        payment_method: paymentMethod,
        plan: planRef,
        plan_line: selection,
      });
      // Applied on the spot: no checkout to open, the billing tab says so.
      if (!checkout.applied) {
        toast.success(
          `Opening ${paymentMethod === "card" ? "secure card" : "crypto"} checkout in a new tab…`
        );
      }
      onCompleted?.(planRef);
      followCheckout(checkout);
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Couldn't start checkout.";
      if (
        CRYPTO_CHECKOUT_ENABLED &&
        message.toLowerCase().includes("card payments aren't available")
      ) {
        onPaymentMethodChange("crypto");
        toast.error("Card checkout isn't available yet - switched to crypto.");
      } else {
        toast.error(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return { isSubmitting, handleContinue };
}
