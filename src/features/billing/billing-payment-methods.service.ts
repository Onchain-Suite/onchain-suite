import type { AxiosError } from "axios";

import { billingRequest, pickOrgId } from "./billing-http";
import type {
  AddPaymentMethodRequest,
  BillingPaymentMethod,
  BillingServiceOptions,
  CardOnFile,
  CardSetupArgs,
  CardSetupLink,
  CardSetupResponse,
  PaymentMethodsListResponse,
  SetDefaultPaymentMethodRequest,
} from "./contracts";

export const billingPaymentMethodsService = {
  /**
   * The org's card on file (`GET /billing/card`) for the "Visa ****4242 / Add
   * card" UI.
   */
  async getCardOnFile(
    organizationId?: string,
    options?: BillingServiceOptions
  ): Promise<CardOnFile> {
    const orgId = organizationId ?? pickOrgId(options);
    try {
      return await billingRequest<CardOnFile>(
        {
          method: "GET",
          url: "/billing/card",
          params: orgId ? { organizationId: orgId } : undefined,
        },
        { orgId: orgId ?? undefined }
      );
    } catch (error) {
      // A brand-new org has no Stripe customer yet, so the card lookup can 404
      // (or 400 "billing not available") before any card exists. That is "no
      // card on file", not a failure - resolve to an empty CardOnFile so the UI
      // shows the Add-card state instead of a red-herring error.
      const status = (error as { cause?: AxiosError }).cause?.response?.status;
      if (status === 404 || status === 400) {
        return { hasCard: false };
      }
      throw error;
    }
  },

  /**
   * Start the hosted card-save flow (`POST /billing/card/setup-intent`) and
   * return the Stripe-hosted setup page URL to redirect the user to. Once they
   * save a card there, Stripe's `setup_intent.succeeded` webhook stores the
   * org's `CardOnFile`, which is what lets auto-charge-on-expiry fire.
   */
  async startCardSetup(
    args?: CardSetupArgs,
    options?: BillingServiceOptions
  ): Promise<CardSetupLink> {
    const orgId = args?.organizationId ?? pickOrgId(options);
    // successUrl/cancelUrl override Stripe's default redirect so the user lands
    // back on our billing tab (?tab=billing) rather than /settings/billing.
    const data: Record<string, unknown> = {};
    if (orgId) data.organizationId = orgId;
    if (args?.successUrl) data.successUrl = args.successUrl;
    if (args?.cancelUrl) data.cancelUrl = args.cancelUrl;
    const res = await billingRequest<CardSetupResponse>(
      { method: "POST", url: "/billing/card/setup-intent", data },
      { orgId: orgId ?? undefined }
    );
    const url =
      res.url ??
      res.setupUrl ??
      res.paymentUrl ??
      res.hostedUrl ??
      res.redirectUrl ??
      null;
    return {
      url: typeof url === "string" && url.length > 0 ? url : null,
      clientSecret:
        typeof res.clientSecret === "string" && res.clientSecret.length > 0
          ? res.clientSecret
          : null,
    };
  },

  /**
   * List payment methods.
   */
  listPaymentMethods(options?: BillingServiceOptions) {
    return billingRequest<PaymentMethodsListResponse>(
      { method: "GET", url: "/billing/payment-methods" },
      options
    );
  },

  /**
   * Add a payment method.
   */
  addPaymentMethod(
    body: AddPaymentMethodRequest,
    options?: BillingServiceOptions
  ) {
    return billingRequest<BillingPaymentMethod>(
      { method: "POST", url: "/billing/payment-methods", data: body },
      options
    );
  },

  /**
   * Remove a payment method by id.
   */
  removePaymentMethod(id: string, options?: BillingServiceOptions) {
    return billingRequest<{ success?: boolean }>(
      { method: "DELETE", url: `/billing/payment-methods/${id}` },
      options
    );
  },

  /**
   * Set default payment method.
   */
  setDefaultPaymentMethod(
    body: SetDefaultPaymentMethodRequest,
    options?: BillingServiceOptions
  ) {
    return billingRequest<{ success?: boolean }>(
      { method: "PUT", url: "/billing/payment-methods/default", data: body },
      options
    );
  },
};
