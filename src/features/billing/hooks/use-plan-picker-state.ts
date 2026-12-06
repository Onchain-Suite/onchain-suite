"use client";

import { useMemo, useState } from "react";

import type { LineQuote } from "../contracts";
import { includedSeatsForPlan } from "../seat-pricing";
import type {
  PaymentMethod,
  PlanPickerProps,
  PlanSelection,
} from "../types/plan-picker";
import { planSubmit, type PlanSubmitResult } from "../utils/plan-change";
import {
  headlinePriceText,
  initialSelection,
  isEmptySuiteList,
  nearCliffTier,
  quoteHeadline,
  resolvePlan,
  type SliderBounds,
  sliderBounds,
  sliderPercent,
} from "../utils/plan-picker-state";
import { usePlanPickerCheckout } from "./use-plan-picker-checkout";
import { usePlanPickerQuote } from "./use-plan-picker-quote";

export interface PlanPickerState {
  selection: PlanSelection;
  setSelection: (selection: PlanSelection) => void;
  paymentMethod: PaymentMethod;
  setPaymentMethod: (method: PaymentMethod) => void;
  units: number;
  contacts: number;
  subscribers: number;
  setContacts: (n: number) => void;
  setSubscribers: (n: number) => void;
  extraSeats: number;
  setExtraSeats: (update: (seats: number) => number) => void;
  quote: LineQuote | undefined;
  isEmptySuite: boolean;
  resolvedPlan: string;
  includedSeats: number;
  submit: PlanSubmitResult;
  isSubmitting: boolean;
  handleContinue: () => Promise<void>;
  bounds: SliderBounds;
  sliderPct: number;
  isCustomVolume: boolean;
  nearCliff: ReturnType<typeof nearCliffTier>;
  priceText: string;
  headlineAnnual: number | null;
}

/** All of the plan picker's state and derived figures; the view only renders. */
export function usePlanPickerState(props: PlanPickerProps): PlanPickerState {
  const { initialPlan, currentPlan, submitLabel, current, onCompleted } = props;
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [selection, setSelection] = useState<PlanSelection>(() =>
    initialSelection(initialPlan)
  );
  const [contacts, setContacts] = useState(current?.units ?? 11_000);
  const [subscribers, setSubscribers] = useState(current?.units ?? 10_000);
  const [extraSeats, setExtraSeats] = useState(0);

  const units = selection === "send" ? subscribers : contacts;
  const { quote, unavailable } = usePlanPickerQuote(
    selection,
    units,
    extraSeats
  );

  const isEmptySuite = isEmptySuiteList(selection, contacts);
  const resolvedPlan = resolvePlan(selection, isEmptySuite, quote);
  const submit = planSubmit({
    resolvedPlan,
    currentPlan,
    units,
    current,
    selection,
    submitLabel,
    quote,
    paymentMethod,
    extraSeats,
  });

  const nextTier = quote?.nextTier;
  const nearCliff = useMemo(
    () => nearCliffTier(selection, nextTier, contacts),
    [selection, nextTier, contacts]
  );

  const { isSubmitting, handleContinue } = usePlanPickerCheckout({
    selection,
    isEmptySuite,
    quote,
    paymentMethod,
    units,
    extraSeats,
    disabled: submit.disabled,
    onPaymentMethodChange: setPaymentMethod,
    onCompleted,
  });

  const bounds = sliderBounds(selection);
  const headline = quoteHeadline(quote);
  // Settled with no figure to show: a failed quote, or one missing its seat total.
  const priceUnknown = unavailable || quote !== undefined;

  return {
    selection,
    setSelection,
    paymentMethod,
    setPaymentMethod,
    units,
    contacts,
    subscribers,
    setContacts,
    setSubscribers,
    extraSeats,
    setExtraSeats,
    quote,
    isEmptySuite,
    resolvedPlan,
    includedSeats: includedSeatsForPlan(resolvedPlan),
    submit,
    isSubmitting,
    handleContinue,
    bounds,
    sliderPct: sliderPercent(units, bounds),
    isCustomVolume: selection === "send" && subscribers > bounds.max,
    nearCliff,
    priceText: headlinePriceText(isEmptySuite, headline.monthly, priceUnknown),
    headlineAnnual: headline.annual,
  };
}
