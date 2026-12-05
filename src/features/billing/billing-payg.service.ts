import { billingRequest } from "./billing-http";
import type { BillingServiceOptions, PaygWallet } from "./contracts";

export const billingPaygService = {
  /**
   * Switch the org onto Pay-As-You-Go (`POST /billing/payg/start`) - flips
   * `organization.plan` to `payg` and grants the one-time $5 trial credit.
   */
  startPayg(organizationId: string, options?: BillingServiceOptions) {
    return billingRequest<Record<string, unknown>>(
      { method: "POST", url: "/billing/payg/start", data: { organizationId } },
      options
    );
  },

  /** `GET /billing/payg/wallet/{orgId}` - balance, unit rates, recent ledger. */
  async getPaygWallet(
    organizationId: string,
    options?: BillingServiceOptions
  ): Promise<PaygWallet> {
    const payload = await billingRequest<Record<string, unknown>>(
      { method: "GET", url: `/billing/payg/wallet/${organizationId}` },
      options
    );
    const raw = payload.balanceUsd;
    const balance =
      raw === null || raw === undefined || raw === "" ? NaN : Number(raw);
    return {
      ...payload,
      // A missing balance is unknown, not an empty wallet (directive 6).
      balanceUsd: Number.isFinite(balance) ? balance : null,
      ledger: Array.isArray(payload.ledger)
        ? (payload.ledger as PaygWallet["ledger"])
        : [],
    };
  },
};
