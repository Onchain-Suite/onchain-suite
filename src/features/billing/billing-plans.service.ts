import { billingRequest, pickOrgId } from "./billing-http";
import type {
  BillingOverview,
  BillingPeriod,
  BillingPlan,
  BillingPlansResponse,
  BillingServiceOptions,
  BillingUsage,
  ContactPricing,
  LineQuote,
  LineQuoteOptions,
  OrgSubscriptionResponse,
  PlanUsageResponse,
  PricedUsageResponse,
} from "./contracts";
import { clampExtraSeats } from "./seat-pricing";
import {
  computeFallbackContactPricing,
  normalizeContactPricing,
} from "./utils/contact-pricing";
import {
  computeFallbackSendPricing,
  normalizeLineQuote,
  SEND_MIN_SUBSCRIBERS,
  suiteFallbackLineQuote,
  withSeatFallback,
} from "./utils/line-quote";
import { normalizeBillingPlans } from "./utils/plan-catalog";

export const billingPlansService = {
  /**
   * Get overview of current plan, usage, and limits.
   *
   * @example
   * const overview = await billingService.getOverview()
   */
  getOverview(options?: BillingServiceOptions) {
    return billingRequest<BillingOverview>(
      { method: "GET", url: "/billing" },
      options
    );
  },

  /**
   * Get detailed usage statistics.
   *
   * @example
   * const usage = await billingService.getUsage({ period: "month" })
   */
  getUsage(
    params?: { period?: BillingPeriod },
    options?: BillingServiceOptions
  ) {
    return billingRequest<BillingUsage>(
      { method: "GET", url: "/billing/usage", params },
      options
    );
  },

  /**
   * Per-meter plan usage (`GET /billing/plan-usage/:organizationId`) -
   * `{ plan, meters: { contacts, emailsPerMonth, aiCredits, onchainCredits,
   * seats, automations, apiKeys, trackedWallets } }`, each meter
   * `{ used, limit, percent, status }`. The `aiCredits` meter is the one that
   * gates the AI assistant / SQL generation / on-chain agent (402
   * AI_CREDITS_EXCEEDED). `onchainCredits` may still arrive only as its old
   * alias `goldrushCredits`: read `onchainCredits ?? goldrushCredits`.
   */
  getPlanUsage(organizationId?: string, options?: BillingServiceOptions) {
    const orgId = organizationId ?? pickOrgId(options);
    if (!orgId) {
      return Promise.reject(
        new Error("No organization selected for plan usage.")
      );
    }
    return billingRequest<PlanUsageResponse>(
      { method: "GET", url: `/billing/plan-usage/${orgId}` },
      { ...options, orgId }
    );
  },

  /**
   * The org's Stripe subscription lifecycle (`GET /billing/subscription/:org`):
   * status, cancelAtPeriodEnd, currentPeriodEnd. Powers the STATUS card and the
   * "cancels on <date>" indicator. Returns `hasSubscription: false` for an org
   * billed another way.
   */
  getSubscription(organizationId?: string, options?: BillingServiceOptions) {
    const orgId = organizationId ?? pickOrgId(options);
    if (!orgId) {
      return Promise.reject(
        new Error("No organization selected for subscription.")
      );
    }
    return billingRequest<OrgSubscriptionResponse>(
      { method: "GET", url: `/billing/subscription/${orgId}` },
      { ...options, orgId }
    );
  },

  /**
   * Itemised usage→cost breakdown (`GET /billing/plan-usage/:org/cost`): each
   * meter's usage priced at the rate card, a wallet-enrichment line, and the
   * period total (plan base + metered usage).
   */
  getPricedUsage(organizationId?: string, options?: BillingServiceOptions) {
    const orgId = organizationId ?? pickOrgId(options);
    if (!orgId) {
      return Promise.reject(
        new Error("No organization selected for usage cost.")
      );
    }
    return billingRequest<PricedUsageResponse>(
      { method: "GET", url: `/billing/plan-usage/${orgId}/cost` },
      { ...options, orgId }
    );
  },

  /**
   * Get current plan and upgrade options.
   */
  getPlan(options?: BillingServiceOptions) {
    return billingRequest<BillingPlan>(
      { method: "GET", url: "/billing/plan" },
      options
    );
  },

  /**
   * List all available plans.
   */
  getPlans(options?: BillingServiceOptions) {
    return billingRequest<unknown>(
      { method: "GET", url: "/billing/plans" },
      options
    ).then((payload): BillingPlansResponse => ({
      plans: normalizeBillingPlans(payload),
    }));
  },

  /**
   * Slider pricing quote for a contact count
   * (`GET /billing/contact-pricing?contacts=N`). Read-only and cheap - meant to
   * be called on every slider drag. Returns the interpolated quote plus the tier
   * anchors for rendering slider marks. See {@link ContactPricing}.
   */
  getContactPricing(
    contacts: number,
    options?: BillingServiceOptions
  ): Promise<ContactPricing> {
    const safe = Math.max(
      0,
      Math.round(Number.isFinite(contacts) ? contacts : 0)
    );
    return (
      billingRequest<unknown>(
        {
          method: "GET",
          url: "/billing/contact-pricing",
          params: { contacts: safe },
        },
        options
      )
        .then((payload) => {
          const parsed = normalizeContactPricing(payload);
          // Endpoint answered but with nothing usable (older backend): use the curve.
          return parsed.anchors.length > 0 || parsed.quote.monthlyPrice > 0
            ? parsed
            : computeFallbackContactPricing(safe);
        })
        // The endpoint isn't on every backend yet (docs/backend.md 2026-08-27);
        // degrade to the documented curve rather than leaving the slider dead.
        .catch(() => computeFallbackContactPricing(safe))
    );
  },

  /**
   * v4.2 unified quote (`GET /billing/quote?plan=<suite|send>&units=<n>`). One
   * slider per line; the count decides the Suite tier. The public quote matches
   * this exactly, so the displayed price equals the charge. Falls back to the
   * SSOT curve when the endpoint is unavailable. See {@link LineQuote}.
   */
  getLineQuote(
    line: "suite" | "send",
    units: number,
    options?: LineQuoteOptions
  ): Promise<LineQuote> {
    const min = line === "send" ? SEND_MIN_SUBSCRIBERS : 0;
    const safe = Math.max(min, Math.round(Number.isFinite(units) ? units : 0));
    const extraSeats = clampExtraSeats(options?.extraSeats);
    return billingRequest<unknown>(
      {
        method: "GET",
        url: "/billing/quote",
        params: {
          plan: line,
          units: safe,
          ...(extraSeats > 0 ? { extraSeats } : {}),
          ...(options?.billingCycle
            ? { billingCycle: options.billingCycle }
            : {}),
        },
      },
      options
    )
      .then((payload) => normalizeLineQuote(payload, line, safe, extraSeats))
      .catch(() =>
        withSeatFallback(
          line === "send"
            ? computeFallbackSendPricing(safe)
            : suiteFallbackLineQuote(safe),
          extraSeats
        )
      );
  },
};
