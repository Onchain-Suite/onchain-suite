/**
 * `POST /billing/card/setup-intent`. In the hosted flow the backend returns a
 * Stripe-hosted setup page `url` to redirect to; the embedded (Elements) flow
 * would instead return `clientSecret`. We normalise the many possible URL field
 * names in {@link billingService.startCardSetup}.
 */
export interface CardSetupResponse {
  url?: string;
  setupUrl?: string;
  paymentUrl?: string;
  hostedUrl?: string;
  redirectUrl?: string;
  clientSecret?: string;
  customerId?: string;
  [key: string]: unknown;
}

/** Optional redirect overrides for {@link billingService.startCardSetup}. */
export interface CardSetupArgs {
  successUrl?: string;
  cancelUrl?: string;
  organizationId?: string;
}

/** The normalised card-setup result: a hosted `url` to redirect to, or a `clientSecret` for Elements. */
export interface CardSetupLink {
  url: string | null;
  clientSecret: string | null;
}

export type PaymentMethodType = "card" | "crypto";

export interface BillingPaymentMethod {
  id: string;
  type: PaymentMethodType;
  brand?: string;
  last4?: string;
  address?: unknown;
  isDefault?: boolean;
  createdAt?: string;
  [key: string]: unknown;
}

export interface PaymentMethodsListResponse {
  items?: BillingPaymentMethod[];
  data?: BillingPaymentMethod[];
  [key: string]: unknown;
}

export interface AddPaymentMethodRequest {
  type: PaymentMethodType;
  last4?: string;
  brand?: string;
  address?: unknown;
  isDefault?: boolean;
}

export interface SetDefaultPaymentMethodRequest {
  id: string;
}
