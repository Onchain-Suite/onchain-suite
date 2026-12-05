import { billingRequest } from "./billing-http";
import type {
  BillingServiceOptions,
  BillingUpgradeResponse,
  CheckoutCreditsBody,
  PlanCheckoutRequest,
  PlanCheckoutResponse,
  SubscribeRequest,
  SubscribeResponse,
  UpgradeBlockradarRequest,
  UpgradeFiatRequest,
} from "./contracts";

export const billingCheckoutService = {
  /**
   * Upgrade plan using fiat checkout.
   *
   * @example
   * const res = await billingService.upgradeFiat({ plan: "Pro" })
   */
  upgradeFiat(body: UpgradeFiatRequest, options?: BillingServiceOptions) {
    return billingRequest<BillingUpgradeResponse>(
      { method: "POST", url: "/billing/upgrade", data: body },
      options
    );
  },

  /**
   * Start a Blockradar crypto checkout for an org plan
   * (POST /billing/checkout/plan → { paymentUrl, reference, plan, cycle,
   * amount }). This is the primary payment path - fiat checkout is disabled
   * in production unless BILLING_FIAT_ENABLED is set server-side.
   */
  checkoutPlan(body: PlanCheckoutRequest, options?: BillingServiceOptions) {
    return billingRequest<PlanCheckoutResponse>(
      { method: "POST", url: "/billing/checkout/plan", data: body },
      options
    );
  },

  /**
   * Start a recurring Stripe subscription (Option-A contact pricing):
   * `POST /billing/subscribe → { url }`. The backend derives the Suite tier from
   * the org's contact count and sets quantity = that count, so the price can't be
   * wrong from the client (`send` stays Send). Redirect the browser to `url`.
   * Return pages come from the request Origin, so each environment lands back on
   * its own billing page. Dormant (400) until the operator sets STRIPE_PLAN_PRICES.
   */
  subscribe(body: SubscribeRequest, options?: BillingServiceOptions) {
    return billingRequest<SubscribeResponse>(
      { method: "POST", url: "/billing/subscribe", data: body },
      options
    );
  },

  /**
   * Stripe Customer Portal session (`GET /billing/portal → { url }`) - the
   * hosted page where a customer cancels, swaps card, and views invoices.
   * Redirect the browser to `url`.
   */
  billingPortal(options?: BillingServiceOptions) {
    return billingRequest<{ url?: string }>(
      { method: "GET", url: "/billing/portal" },
      options
    );
  },

  /**
   * `POST /billing/checkout/credits` - Blockradar checkout that tops up the
   * PAYG wallet on webhook confirmation ($10–$1000).
   */
  checkoutCredits(body: CheckoutCreditsBody, options?: BillingServiceOptions) {
    return billingRequest<PlanCheckoutResponse>(
      { method: "POST", url: "/billing/checkout/credits", data: body },
      options
    );
  },

  /**
   * Upgrade plan using Blockradar (crypto checkout).
   */
  upgradeBlockradar(
    body: UpgradeBlockradarRequest,
    options?: BillingServiceOptions
  ) {
    return billingRequest<BillingUpgradeResponse>(
      { method: "POST", url: "/billing/upgrade/blockradar", data: body },
      options
    );
  },

  /**
   * Check status of a specific Blockradar upgrade reference.
   */
  getBlockradarUpgradeStatus(
    reference: string,
    options?: BillingServiceOptions
  ) {
    return billingRequest<BillingUpgradeResponse>(
      { method: "GET", url: `/billing/upgrade/blockradar/${reference}` },
      options
    );
  },

  /** `POST /billing/upgrade/{reference}/cancel` - cancel a pending checkout. */
  cancelUpgrade(reference: string, options?: BillingServiceOptions) {
    return billingRequest<BillingUpgradeResponse>(
      { method: "POST", url: `/billing/upgrade/${reference}/cancel` },
      options
    );
  },
};
