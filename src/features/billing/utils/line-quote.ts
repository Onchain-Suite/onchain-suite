import { isJsonObject } from "@/lib/utils";

import type { LineQuote } from "../contracts";
import { clampExtraSeats } from "../seat-pricing";
import { num, SUITE_TIER_ANCHORS } from "./contact-pricing";
import { pickPlanString } from "./plan-catalog";

export { SUITE_TIER_ANCHORS };

/* ---------- v4.2 unified line quote (GET /billing/quote?plan=&units=) ----------
   One slider per line; the contact count DECIDES the Suite tier (bands), and the
   public quote matches the authenticated charge exactly, so shown == charged. */

export const SEND_MIN_SUBSCRIBERS = 1000;

/** The pricing/quote endpoint failed or answered without a usable price. */
export class BillingQuoteUnavailableError extends Error {
  constructor(readonly endpoint: "quote" | "contact-pricing") {
    super(`Billing ${endpoint} is unavailable`);
    this.name = "BillingQuoteUnavailableError";
  }
}

/** A usable, non-negative price, or null (strings, NaN, negatives, missing). */
const price = (v: unknown): number | null => {
  const n = num(v);
  return n !== null && n >= 0 ? n : null;
};

/**
 * Normalize `GET /billing/quote`. Returns null when the payload carries no
 * usable price: the caller treats that as "unknown", never as a guessed number.
 * Seat fields the backend omits stay undefined (not computed here).
 */
export const normalizeLineQuote = (
  payload: unknown,
  line: "suite" | "send",
  requested: number,
  requestedSeats = 0
): LineQuote | null => {
  const root = isJsonObject(payload)
    ? ((payload.data ?? payload) as Record<string, unknown>)
    : {};
  const monthly = price(root.monthlyPrice ?? root.price);
  if (monthly === null) return null;
  const extraSeats = clampExtraSeats(num(root.extraSeats) ?? requestedSeats);
  const seatMonthly =
    price(root.seatMonthlyPrice) ?? (extraSeats > 0 ? undefined : 0);
  const totalMonthly =
    price(root.totalMonthlyPrice) ??
    (seatMonthly === undefined ? undefined : monthly + seatMonthly);
  const annual = price(root.annualPrice);
  const nt = isJsonObject(root.nextTier) ? root.nextTier : null;
  const band = isJsonObject(root.band) ? root.band : undefined;
  const bandFrom = band ? num(band.from) : null;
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
    annualPrice: annual ?? monthly * 12,
    atMinimum: root.atMinimum === true,
    band:
      band && bandFrom !== null
        ? { from: bandFrom, to: num(band.to) }
        : undefined,
    nextTier: nt
      ? {
          plan: pickPlanString(nt.plan, nt.slug, nt.label)?.toLowerCase() ?? "",
          label: pickPlanString(nt.label, nt.planLabel, nt.plan) ?? "",
          units: num(nt.contacts ?? nt.units ?? nt.subscribers),
          monthlyPrice: price(nt.monthlyPrice ?? nt.price),
          stepUp: price(nt.stepUp),
        }
      : null,
    extraSeats,
    seatMonthlyPrice: seatMonthly,
    seatAnnualPrice:
      price(root.seatAnnualPrice) ??
      (seatMonthly === undefined ? undefined : seatMonthly * 12),
    totalMonthlyPrice: totalMonthly,
    totalAnnualPrice:
      price(root.totalAnnualPrice) ??
      (totalMonthly === undefined ? undefined : totalMonthly * 12),
  };
};
