import { formatUsd, MISSING } from "@/utils/number-format";

import {
  SEND_INPUT_MAX,
  SEND_MAX,
  SEND_SLIDER_STEP,
  SUITE_MAX,
  SUITE_MIN,
  SUITE_SLIDER_STEP,
} from "../constants/plan-picker";
import type { LineQuote } from "../contracts";
import type { PlanSelection } from "../types/plan-picker";
import { SEND_MIN_SUBSCRIBERS } from "./line-quote";

/**
 * Whole-dollar plan price ("$39"; quotes are whole dollars). Unknown, NaN or a
 * non-number is MISSING ("-"), never "$0". A real 0 stays "$0".
 */
export const usd = (n: unknown): string => {
  if (formatUsd(n) === MISSING) return MISSING;
  return `$${Math.round(Number(n)).toLocaleString("en-US")}`;
};

export const clamp = (n: number, lo: number, hi: number): number =>
  Math.min(hi, Math.max(lo, n));

/** The line a `initialPlan` slug/name pre-selects; anything else is Suite. */
export function initialSelection(initialPlan?: string): PlanSelection {
  const p = (initialPlan ?? "").trim().toLowerCase();
  if (p === "payg" || p === "pay as you go") return "payg";
  if (p === "send") return "send";
  return "suite";
}

/** An empty Suite list is free: 0 contacts is pay-as-you-go, not a $0 tier. */
export function isEmptySuiteList(
  selection: PlanSelection,
  contacts: number
): boolean {
  return selection === "suite" && contacts <= 0;
}

export function resolvePlan(
  selection: PlanSelection,
  isEmptySuite: boolean,
  quote: LineQuote | undefined
): string {
  if (selection === "payg" || isEmptySuite) return "payg";
  if (selection === "send") return "send";
  return quote?.plan ?? "launch";
}

/** Warn as the handle nears a tier boundary (the price is a real cliff there). */
export function nearCliffTier(
  selection: PlanSelection,
  nextTier: LineQuote["nextTier"],
  contacts: number
): NonNullable<LineQuote["nextTier"]> | null {
  if (selection !== "suite" || !nextTier) return null;
  const boundary = nextTier.units;
  if (boundary === null || boundary <= 0) return null;
  return contacts >= boundary * 0.85 && contacts < boundary ? nextTier : null;
}

export interface SliderBounds {
  min: number;
  max: number;
  /** The typed input accepts a custom number above the slider ceiling (Send). */
  inputMax: number;
  step: number;
}

export function sliderBounds(selection: PlanSelection): SliderBounds {
  if (selection === "send") {
    return {
      min: SEND_MIN_SUBSCRIBERS,
      max: SEND_MAX,
      inputMax: SEND_INPUT_MAX,
      step: SEND_SLIDER_STEP,
    };
  }
  return {
    min: SUITE_MIN,
    max: SUITE_MAX,
    inputMax: SUITE_MAX,
    step: SUITE_SLIDER_STEP,
  };
}

export function sliderPercent(units: number, bounds: SliderBounds): number {
  return (
    ((clamp(units, bounds.min, bounds.max) - bounds.min) /
      (bounds.max - bounds.min)) *
    100
  );
}

/** What a typed value becomes: rounded, NaN as 0, held inside the input range. */
export function parseVolumeInput(raw: string, bounds: SliderBounds): number {
  return clamp(Math.round(Number(raw) || 0), bounds.min, bounds.inputMax);
}

export interface Headline {
  monthly: number | null;
  annual: number | null;
}

/**
 * Plan + seats, straight from the quote (backend prices seats with the same
 * function checkout charges, so this equals what's billed). With seats added
 * but no backend total, the headline is unknown rather than a plan-only price
 * that under-reports what is billed.
 */
export function quoteHeadline(quote: LineQuote | undefined): Headline {
  if (!quote) return { monthly: null, annual: null };
  const seated = (quote.extraSeats ?? 0) > 0;
  return {
    monthly: quote.totalMonthlyPrice ?? (seated ? null : quote.monthlyPrice),
    annual: quote.totalAnnualPrice ?? (seated ? null : quote.annualPrice),
  };
}

/**
 * The big price: "Free" for an empty Suite, "-" when the quote is unavailable
 * or incomplete, and an ellipsis while it is still loading.
 */
export function headlinePriceText(
  isEmptySuite: boolean,
  monthly: number | null,
  unavailable = false
): string {
  if (isEmptySuite) return "Free";
  if (monthly !== null) return usd(monthly);
  return unavailable ? MISSING : "\u2026";
}
