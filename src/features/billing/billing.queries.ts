import { queryOptions } from "@tanstack/react-query";

import { billingService } from "./billing.service";
import type { BillingPeriod } from "./contracts";
import { renewalService } from "./renewal.service";
import type { PlanSelection } from "./types/plan-picker";

/**
 * Hierarchical keys for every billing read. `billingKeys.all` is the prefix a
 * payment confirmation invalidates to refresh the whole billing tab.
 */
export const billingKeys = {
  all: ["billing"] as const,
  overview: () => [...billingKeys.all, "overview"] as const,
  usage: (period: BillingPeriod) =>
    [...billingKeys.all, "usage", period] as const,
  plan: () => [...billingKeys.all, "plan"] as const,
  plans: () => [...billingKeys.all, "plans"] as const,
  planUsage: (orgId: string | null) =>
    [...billingKeys.all, "plan-usage", orgId] as const,
  subscription: (orgId: string | null) =>
    [...billingKeys.all, "subscription", orgId] as const,
  pricedUsage: (orgId: string | null) =>
    [...billingKeys.all, "priced-usage", orgId] as const,
  customerInvoices: () => [...billingKeys.all, "customer-invoices"] as const,
  cardOnFile: () => [...billingKeys.all, "card-on-file"] as const,
  paygWallet: (orgId: string | null) =>
    [...billingKeys.all, "payg-wallet", orgId] as const,
  renewal: (orgId: string | null) =>
    [...billingKeys.all, "renewal", orgId] as const,
  checkoutStatus: (reference: string | undefined) =>
    [...billingKeys.all, "checkout-status", reference] as const,
  lineQuote: (selection: PlanSelection, units: number, extraSeats: number) =>
    [...billingKeys.all, "line-quote", selection, units, extraSeats] as const,
};

/**
 * One endpoint, one key. Per-screen options that differ (staleTime, polling,
 * retry) stay at the call site. Org-scoped reads carry their own `enabled`
 * guard, so a missing org never fires a request.
 */
export const billingQueries = {
  overview: () =>
    queryOptions({
      queryKey: billingKeys.overview(),
      queryFn: () => billingService.getOverview(),
    }),
  usage: (period: BillingPeriod) =>
    queryOptions({
      queryKey: billingKeys.usage(period),
      queryFn: () => billingService.getUsage({ period }),
    }),
  plan: () =>
    queryOptions({
      queryKey: billingKeys.plan(),
      queryFn: () => billingService.getPlan(),
    }),
  plans: () =>
    queryOptions({
      queryKey: billingKeys.plans(),
      queryFn: () => billingService.getPlans(),
    }),
  planUsage: (orgId: string | null) =>
    queryOptions({
      queryKey: billingKeys.planUsage(orgId),
      queryFn: () => billingService.getPlanUsage(orgId ?? undefined),
      enabled: Boolean(orgId),
    }),
  subscription: (orgId: string | null) =>
    queryOptions({
      queryKey: billingKeys.subscription(orgId),
      queryFn: () => billingService.getSubscription(orgId ?? undefined),
      enabled: Boolean(orgId),
    }),
  pricedUsage: (orgId: string | null) =>
    queryOptions({
      queryKey: billingKeys.pricedUsage(orgId),
      queryFn: () =>
        billingService.getPricedUsage(orgId ?? undefined, {
          orgId: orgId ?? undefined,
        }),
      enabled: Boolean(orgId),
    }),
  customerInvoices: () =>
    queryOptions({
      queryKey: billingKeys.customerInvoices(),
      queryFn: () => billingService.getBillingInvoices(),
    }),
  cardOnFile: () =>
    queryOptions({
      queryKey: billingKeys.cardOnFile(),
      queryFn: () => billingService.getCardOnFile(),
    }),
  paygWallet: (orgId: string | null) =>
    queryOptions({
      queryKey: billingKeys.paygWallet(orgId),
      queryFn: () => {
        if (!orgId) throw new Error("No active organization");
        return billingService.getPaygWallet(orgId, { orgId });
      },
      enabled: Boolean(orgId),
    }),
  renewal: (orgId: string | null) =>
    queryOptions({
      queryKey: billingKeys.renewal(orgId),
      queryFn: () => renewalService.getOffer(),
      enabled: Boolean(orgId),
    }),
  /** Blockradar deposit status; callers add `enabled` and the polling. */
  checkoutStatus: (reference: string | undefined) =>
    queryOptions({
      queryKey: billingKeys.checkoutStatus(reference),
      queryFn: () => billingService.getBlockradarUpgradeStatus(reference ?? ""),
    }),
  lineQuote: (selection: PlanSelection, units: number, extraSeats: number) =>
    queryOptions({
      queryKey: billingKeys.lineQuote(selection, units, extraSeats),
      queryFn: () =>
        billingService.getLineQuote(
          selection === "send" ? "send" : "suite",
          units,
          { extraSeats }
        ),
      enabled: selection !== "payg",
    }),
};
