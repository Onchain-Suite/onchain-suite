"use client";

import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { CRYPTO_CHECKOUT_ENABLED } from "../constants/plan-picker";
import { usePlanPickerState } from "../hooks/use-plan-picker-state";
import type { PlanPickerProps } from "../types/plan-picker";
import { LineChooser } from "./plan-picker/line-chooser";
import { PaygCard } from "./plan-picker/payg-card";
import { PaymentMethodToggle } from "./plan-picker/payment-method-toggle";
import { SizedPlanCard } from "./plan-picker/sized-plan-card";
import { SubmitFooter } from "./plan-picker/submit-footer";

export type { PlanPickerProps } from "../types/plan-picker";

const ArrowLeftIcon = hugeicon(ArrowLeft01Icon, "ArrowLeftIcon");

/**
 * The canonical plan picker, shared by onboarding and Settings > Billing. It is
 * slider-first per docs/pricing.md v4.2: one slider per line, and the contact
 * count DECIDES the Suite tier (Launch 0-24,999, Growth 25,000-74,999, Pro
 * 75,000+) - there is no tier picker. The quote comes from GET /billing/quote,
 * whose public equivalent matches the charge exactly, so the shown price is what
 * is billed. Payment defaults to Stripe (card) with a crypto (USDC) fallback.
 */
export function PlanPicker(props: PlanPickerProps) {
  const { onBack } = props;
  const state = usePlanPickerState(props);
  const { selection } = state;

  return (
    <div>
      {onBack ? (
        <Button
          type="button"
          variant="ghost"
          onClick={onBack}
          disabled={state.isSubmitting}
          className="mb-4 flex items-center gap-2 rounded-xl"
        >
          <ArrowLeftIcon aria-hidden="true" className="h-4 w-4" />
          Back
        </Button>
      ) : null}

      {/* Stripe (card) only: the toggle returns by flipping CRYPTO_CHECKOUT_ENABLED. */}
      {CRYPTO_CHECKOUT_ENABLED && (
        <PaymentMethodToggle
          value={state.paymentMethod}
          onChange={state.setPaymentMethod}
        />
      )}

      <LineChooser value={selection} onChange={state.setSelection} />

      {selection === "payg" ? (
        <PaygCard />
      ) : (
        <SizedPlanCard state={state} selection={selection} />
      )}

      <SubmitFooter
        isSubmitting={state.isSubmitting}
        disabled={state.submit.disabled}
        label={state.submit.label}
        hint={state.submit.hint}
        onContinue={state.handleContinue}
      />
    </div>
  );
}
