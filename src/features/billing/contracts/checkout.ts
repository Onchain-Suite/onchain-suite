import type { BillingPlanName } from "./plans";

export interface UpgradeFiatRequest {
  plan: BillingPlanName;
}

export interface UpgradeBlockradarRequest {
  desiredListSize: number;
  /** Catalog slug ("launch"…) or a billing_plans row id, per API_ENDPOINTS.md. */
  plan?: BillingPlanName | (string & {});
}

export interface BillingUpgradeResponse {
  success?: boolean;
  checkoutUrl?: string;
  reference?: string;
  message?: string;
  data?: unknown;
  [key: string]: unknown;
}

/** Catalog slugs accepted by POST /billing/checkout/plan (docs/backend.md). */
/**
 * Sellable lineup per docs/pricing.md v4.2: Launch $39 · Growth $349 ·
 * Pro $1,622 (PAYG is the signup default, not a checkout slug). `starter`,
 * `scale` and `pro_plus` are not sellable tiers - checkout 404s on them.
 */
export type PlanCheckoutSlug = "launch" | "growth" | "pro";

export interface PlanCheckoutRequest {
  /** Known catalog slugs, or any backend-provided slug string. */
  plan: PlanCheckoutSlug | (string & {});
  organizationId: string;
  billingCycle?: "monthly" | "annual";
  /**
   * "crypto" (Blockradar, default) or "card" (Stripe-hosted checkout -
   * docs/backend.md 2026-07-28). Card returns `mode: "stripe_checkout"`;
   * 400 FIAT_CHECKOUT_UNAVAILABLE when Stripe isn't configured.
   */
  paymentMethod?: "crypto" | "card";
  /**
   * Pricing-slider contact capacity (API_ENDPOINTS.md). Priced by the SAME curve
   * as `GET /billing/contact-pricing`, so the charge equals the quote. Ignored at
   * or below the tier's own contact limit; omit for a plain tier purchase. This
   * field belongs on `checkout/plan` - NOT the legacy `/billing/upgrade*`
   * endpoints, which price on a different one-time curve and grant no org
   * capacity. On payment the backend writes `metadata.billing.contactCapacity`.
   */
  contacts?: number;
  /**
   * Seats to buy ABOVE the tier's included count (a DELTA, 0-50, not a total).
   * Priced at $10/seat by the same `seatSurcharge` `GET /billing/quote` uses, so
   * shown == charged by construction. On payment the backend raises
   * `metadata.billing.seatCapacity`. Belongs on `checkout/plan`, not upgrade*.
   */
  extraSeats?: number;
}

/**
 * Response of POST /billing/checkout/plan - Blockradar crypto checkout.
 * `mode: "static_link"` means paymentUrl is the hosted static payment link
 * (pre-filled amount); the webhook matches the echoed reference either way.
 */
export interface PlanCheckoutResponse {
  mode?: "static_link" | string;
  paymentUrl?: string;
  reference?: string;
  plan?: string;
  cycle?: string;
  amount?: number | string;
  [key: string]: unknown;
}

/** Request for POST /billing/subscribe (recurring Stripe subscription Checkout). */
export interface SubscribeRequest {
  /** "send" or a Suite key; the backend re-derives the Suite tier from list size. */
  plan: PlanCheckoutSlug | "send" | (string & {});
  /** Defaults to the active org on the backend. */
  organizationId?: string;
  /** Normally omitted - the backend uses the request Origin for return URLs. */
  returnUrl?: string;
  /**
   * Seats to buy ABOVE the tier's included count (a DELTA, 0-50, not a total).
   * Billed as a second recurring line item at $10/seat/mo. The backend clamps
   * and prices them by the same function the quote uses, so shown == charged.
   * Omit (or 0) for a plan-only subscription.
   */
  extraSeats?: number;
  /**
   * The size on the plan slider: contacts for Suite, subscribers for Send. The
   * backend bills the larger of this and the workspace's real count, which is
   * the size the picker's quote priced. Without it the card path billed the
   * real count alone (a 20-contact workspace choosing 5,000 was quoted $65 and
   * charged $12.85), so it is always sent when the picker has one.
   */
  contacts?: number;
}

/** Response of POST /billing/subscribe - the hosted Stripe Checkout URL. */
export interface SubscribeResponse {
  url?: string;
  [key: string]: unknown;
}

/** Request body of `POST /billing/checkout/credits`. */
export interface CheckoutCreditsBody {
  organizationId: string;
  amountUsd: number;
}
