import { billingCheckoutService } from "./billing-checkout.service";
import { billingInvoicesService } from "./billing-invoices.service";
import { billingPaygService } from "./billing-payg.service";
import { billingPaymentMethodsService } from "./billing-payment-methods.service";
import { billingPlansService } from "./billing-plans.service";

export { billingRequest } from "./billing-http";
export type {
  AddPaymentMethodRequest,
  BillingInvoice,
  BillingOverview,
  BillingPaymentMethod,
  BillingPeriod,
  BillingPlan,
  BillingPlanName,
  BillingPlansResponse,
  BillingServiceOptions,
  BillingUpgradeResponse,
  BillingUsage,
  BillingUsageItem,
  BillingUsageSummary,
  CardOnFile,
  CardSetupArgs,
  CardSetupLink,
  CardSetupResponse,
  CheckoutCreditsBody,
  ContactPricing,
  ContactPricingAnchor,
  ContactPricingQuote,
  CustomerInvoice,
  InvoiceDownloadResponse,
  InvoiceListResponse,
  InvoiceStatus,
  LineQuote,
  LineQuoteOptions,
  ListInvoicesParams,
  PaygLedgerEntry,
  PaygMeterSpend,
  PaygWallet,
  PaymentMethodsListResponse,
  PaymentMethodType,
  PlanCheckoutRequest,
  PlanCheckoutResponse,
  PlanCheckoutSlug,
  PlanUsageMeter,
  PlanUsageMeters,
  PlanUsageMeterStatus,
  PlanUsageResponse,
  PricedUsageLine,
  PricedUsageResponse,
  SetDefaultPaymentMethodRequest,
  SubscribeRequest,
  SubscribeResponse,
  UpgradeBlockradarRequest,
  UpgradeFiatRequest,
} from "./contracts";
export {
  computeFallbackContactPricing,
  normalizeContactPricing,
} from "./utils/contact-pricing";
export {
  computeFallbackSendPricing,
  SEND_MIN_SUBSCRIBERS,
  SUITE_TIER_ANCHORS,
} from "./utils/line-quote";
export { normalizeBillingPlans } from "./utils/plan-catalog";

/**
 * Entry of the billing API: composes the per-family service objects so
 * `billingService.x(...)` keeps working for every caller (and stays mockable
 * as one object in tests).
 */
export const billingService = {
  ...billingPlansService,
  ...billingCheckoutService,
  ...billingPaygService,
  ...billingInvoicesService,
  ...billingPaymentMethodsService,
};
