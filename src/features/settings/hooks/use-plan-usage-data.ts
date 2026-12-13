"use client";

import { useQuery } from "@tanstack/react-query";

import { getSelectedOrganizationId } from "@/lib/utils";

import { billingQueries } from "@/billing";
import { USER_BILLING_QUERY_OPTIONS } from "@/settings/constants/billing";
import { overviewNamesPlan } from "@/settings/utils/plan-name";

/**
 * The five reads behind "Plan & usage".
 *
 * `GET /billing` and `GET /billing/plan` are USER-level and can disagree with
 * the org's real plan after a Stripe subscribe (the webhook projects the plan
 * onto the org, not the user's Subscription row). The canonical per-ORG plan
 * is `GET /billing/plan-usage/:org`; the user-level values are the fallback
 * when no org is selected or it fails. `GET /billing/plan` is asked only when
 * the overview cannot name the plan. The subscription lifecycle endpoint is
 * new: until it is deployed it 404s and the status falls back to the legacy
 * one, so a missing endpoint never breaks the panel.
 */
export function usePlanUsageData() {
  const orgId = getSelectedOrganizationId();

  const overview = useQuery({
    ...billingQueries.overview(),
    ...USER_BILLING_QUERY_OPTIONS,
  });
  const usage = useQuery({
    ...billingQueries.usage("month"),
    ...USER_BILLING_QUERY_OPTIONS,
  });
  const plan = useQuery({
    ...billingQueries.plan(),
    enabled: overview.isFetched && !overviewNamesPlan(overview.data),
    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
  const planUsage = useQuery({
    ...billingQueries.planUsage(orgId),
    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
  const subscription = useQuery({
    ...billingQueries.subscription(orgId),
    retry: false,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  return { overview, usage, plan, planUsage, subscription };
}
