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

export const usd = (n: number): string =>
  `$${Math.round(n).toLocaleString("en-US")}`;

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
  if (boundary <= 0) return null;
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
 * function checkout charges, so this equals what's billed).
 */
export function quoteHeadline(quote: LineQuote | undefined): Headline {
  if (!quote) return { monthly: null, annual: null };
  return {
    monthly: quote.totalMonthlyPrice ?? quote.monthlyPrice,
    annual: quote.totalAnnualPrice ?? quote.annualPrice,
  };
}

/** The big price: "Free" for an empty Suite, "…" while there is no quote. */
export function headlinePriceText(
  isEmptySuite: boolean,
  monthly: number | null
): string {
  if (isEmptySuite) return "Free";
  return monthly !== null ? usd(monthly) : "…";
}
