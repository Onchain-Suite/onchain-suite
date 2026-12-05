import { isJsonObject } from "@/lib/utils";

import type { LineQuote } from "../contracts";
import { clampExtraSeats, SEAT_PRICE_USD } from "../seat-pricing";
import {
  computeFallbackContactPricing,
  FALLBACK_PRICING_ANCHORS,
  num,
} from "./contact-pricing";
import { pickPlanString } from "./plan-catalog";

/* ---------- v4.2 unified line quote (GET /billing/quote?plan=&units=) ----------
   One slider per line; the contact count DECIDES the Suite tier (bands), and the
   public quote matches the authenticated charge exactly, so shown == charged. */

const SEND_BASE_FEE = 6; // $/mo
const SEND_RATE_PER_1K = 3.95; // $ per 1,000 subscribers
export const SEND_MIN_SUBSCRIBERS = 1000;
/** SSOT contact stops for the Suite slider (Launch/Growth/Pro references). */
export const SUITE_TIER_ANCHORS = FALLBACK_PRICING_ANCHORS;

export const suiteFallbackLineQuote = (contacts: number): LineQuote => {
  const { quote } = computeFallbackContactPricing(contacts);
  const next = quote.nextTier;
  // Cliff = the jump crossing the boundary: price just under the boundary on the
  // current band vs the next tier's reference price (+$74 at 25k, +$609 at 75k).
  let stepUp = 0;
  if (next) {
    const belowBoundary = computeFallbackContactPricing(next.contacts - 1).quote
      .monthlyPrice;
    stepUp = Math.max(0, next.monthlyPrice - belowBoundary);
  }
  return {
    line: "suite",
    plan: quote.plan || "launch",
    planLabel: quote.planLabel || "Launch",
    unitLabel: "contacts",
    units: quote.contacts,
    monthlyPrice: quote.monthlyPrice,
    annualPrice: quote.annualPrice ?? quote.monthlyPrice * 12,
    nextTier: next
      ? {
          plan: next.plan,
          label: next.planLabel,
          units: next.contacts,
          monthlyPrice: next.monthlyPrice,
          stepUp,
        }
      : null,
  };
};

export const computeFallbackSendPricing = (subscribers: number): LineQuote => {
  const n = Math.max(
    SEND_MIN_SUBSCRIBERS,
    Math.round(Number.isFinite(subscribers) ? subscribers : 0)
  );
  const monthly = Math.round(SEND_BASE_FEE + SEND_RATE_PER_1K * (n / 1000));
  return {
    line: "send",
    plan: "send",
    planLabel: "Send",
    unitLabel: "subscribers",
    units: n,
    monthlyPrice: monthly,
    annualPrice: monthly * 12,
    atMinimum: subscribers <= SEND_MIN_SUBSCRIBERS,
    nextTier: null,
  };
};

/**
 * Fold an extra-seat surcharge onto a fallback quote at the SSOT rate. Only used
 * when the backend quote is unavailable (everything is already a client estimate
 * there); the live path prefers the backend's own seat fields.
 */
export const withSeatFallback = (
  quote: LineQuote,
  extraSeats: number
): LineQuote => {
  const seats = clampExtraSeats(extraSeats);
  if (seats <= 0) return quote;
  const seatMonthly = seats * SEAT_PRICE_USD;
  const baseAnnual = quote.annualPrice ?? quote.monthlyPrice * 12;
  return {
    ...quote,
    extraSeats: seats,
    seatMonthlyPrice: seatMonthly,
    seatAnnualPrice: seatMonthly * 12,
    totalMonthlyPrice: quote.monthlyPrice + seatMonthly,
    totalAnnualPrice: baseAnnual + seatMonthly * 12,
  };
};

export const normalizeLineQuote = (
  payload: unknown,
  line: "suite" | "send",
  requested: number,
  requestedSeats = 0
): LineQuote => {
  const root = isJsonObject(payload)
    ? ((payload.data ?? payload) as Record<string, unknown>)
    : {};
  const monthly = num(root.monthlyPrice ?? root.price);
  if (monthly === null || monthly < 0) {
    return withSeatFallback(
      line === "send"
        ? computeFallbackSendPricing(requested)
        : suiteFallbackLineQuote(requested),
      requestedSeats
    );
  }
  // Prefer the backend's authoritative seat line; fall back to the SSOT rate
  // only when the response omits it (older backend).
  const extraSeats = clampExtraSeats(num(root.extraSeats) ?? requestedSeats);
  const seatMonthly = num(root.seatMonthlyPrice) ?? extraSeats * SEAT_PRICE_USD;
  const totalMonthly = num(root.totalMonthlyPrice) ?? monthly + seatMonthly;
  const nt = isJsonObject(root.nextTier) ? root.nextTier : null;
  const band = isJsonObject(root.band) ? root.band : undefined;
  return {
    line,
    plan:
      pickPlanString(root.plan, root.slug, root.planLabel)?.toLowerCase() ??
      (line === "send" ? "send" : "launch"),
    planLabel:
      pickPlanString(root.planLabel, root.label, root.plan) ??
      (line === "send" ? "Send" : "Launch"),
    unitLabel:
      typeof root.unitLabel === "string"
        ? root.unitLabel
        : line === "send"
          ? "subscribers"
          : "contacts",
    units: num(root.units ?? root.contacts ?? root.subscribers) ?? requested,
    monthlyPrice: monthly,
    annualPrice: num(root.annualPrice) ?? monthly * 12,
    atMinimum: root.atMinimum === true,
    band: band ? { from: num(band.from) ?? 0, to: num(band.to) } : undefined,
    nextTier: nt
      ? {
          plan: pickPlanString(nt.plan, nt.slug, nt.label)?.toLowerCase() ?? "",
          label: pickPlanString(nt.label, nt.planLabel, nt.plan) ?? "",
          units: num(nt.contacts ?? nt.units ?? nt.subscribers) ?? 0,
          monthlyPrice: num(nt.monthlyPrice ?? nt.price) ?? 0,
          stepUp: num(nt.stepUp) ?? 0,
        }
      : null,
    extraSeats,
    seatMonthlyPrice: seatMonthly,
    seatAnnualPrice: num(root.seatAnnualPrice) ?? seatMonthly * 12,
    totalMonthlyPrice: totalMonthly,
    totalAnnualPrice: num(root.totalAnnualPrice) ?? totalMonthly * 12,
  };
};
