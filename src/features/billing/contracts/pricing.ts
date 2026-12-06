import type { BillingServiceOptions } from "./request";

/**
 * Slider pricing (`GET /billing/contact-pricing?contacts=N` → `{ quote, anchors }`,
 * docs/backend.md 2026-08-27). Interpolates between the named tiers so the space
 * between anchors stops being a cliff: an org with 11,000 contacts gets Launch's
 * features at 11,000 contacts instead of being pushed onto Growth. Read-only and
 * cheap - safe to call on every drag. Entitlements come from the LOWER anchor.
 */
export interface ContactPricingQuote {
  contacts: number;
  monthlyPrice: number;
  annualPrice: number | null;
  /** Slug of the tier whose features apply (the lower anchor). */
  plan: string;
  planLabel: string;
  /** True when `contacts` lands exactly on a named tier. */
  isNamedTier: boolean;
  /** The next tier up, for "unlock X at N contacts" hints. */
  nextTier: ContactPricingAnchor | null;
  /** $ per extra contact in the current band. */
  marginalRate: number | null;
}

/** One tier stop for rendering the slider marks. */
export interface ContactPricingAnchor {
  plan: string;
  planLabel: string;
  contacts: number;
  monthlyPrice: number;
  annualPrice?: number | null;
}

export interface ContactPricing {
  /** Null when the endpoint answered without a usable price (unknown, not $0). */
  quote: ContactPricingQuote | null;
  anchors: ContactPricingAnchor[];
}

export interface LineQuote {
  line: "suite" | "send";
  /** Tier slug for Suite (launch/growth/pro), or "send". */
  plan: string;
  planLabel: string;
  /** "contacts" (Suite) or "subscribers" (Send). */
  unitLabel: string;
  units: number;
  /** Whole dollars, never cents. A failed quote has no LineQuote at all. */
  monthlyPrice: number;
  annualPrice: number | null;
  /** Send: true when at/below the minimum subscribers. */
  atMinimum?: boolean;
  /** Suite: the contact band this size falls in. */
  band?: { from: number; to: number | null };
  /** The next tier up + the $ jump crossing into it (the price cliff). */
  nextTier?: {
    plan: string;
    label: string;
    /** Null when the backend omitted the field: unknown, never 0. */
    units: number | null;
    monthlyPrice: number | null;
    stepUp: number | null;
  } | null;
  /** Extra seats above the tier's included count (echoed from the request). */
  extraSeats?: number;
  /** Monthly $ for the extra seats alone (0 when none). */
  seatMonthlyPrice?: number;
  seatAnnualPrice?: number | null;
  /**
   * Plan + seats. This is what a customer pays, so it is what the UI must show:
   * driving the headline off this keeps shown == charged when seats are added.
   */
  totalMonthlyPrice?: number;
  totalAnnualPrice?: number | null;
}

/** Options of `billingService.getLineQuote`. */
export interface LineQuoteOptions extends BillingServiceOptions {
  /** Seats ABOVE the tier's included count (a delta, 0-50). */
  extraSeats?: number;
  billingCycle?: "monthly" | "annual";
}
