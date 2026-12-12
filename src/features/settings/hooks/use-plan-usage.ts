"use client";

import { useMemo } from "react";

import { usePlanUsageData } from "@/settings/hooks/use-plan-usage-data";
import {
  asObject,
  canonicalPlan,
  isBillingUnavailable,
  resolvePlanKey,
  resolvePlanName,
} from "@/settings/utils/plan-name";
import { planPrice } from "@/settings/utils/plan-price";
import {
  type PlanStatusView,
  planStatusView,
} from "@/settings/utils/plan-status";
import {
  type UsageBlockState,
  usageBlockState,
  type UsageRow,
  usageRows,
} from "@/settings/utils/usage-rows";

export interface PlanUsageView {
  /** Null when no read names the plan: rendered as a dash, never as a plan. */
  planName: string | null;
  /** The plan's slug or name for logic (not display); empty when unknown. */
  planKey: string;
  /** Null when unknown: rendered as a dash. */
  priceLabel: string | null;
  /** Null when unknown: rendered as a dash. */
  billingCycleLabel: string | null;
  status: PlanStatusView;
}

export interface UsageBlock {
  state: UsageBlockState;
  rows: UsageRow[];
}

export interface PlanUsageResult {
  plan: PlanUsageView;
  usage: UsageBlock;
}

/**
 * What the "Plan & usage" card shows: the plan tiles and the usage meters. The
 * workspace's own meters (`GET /billing/plan-usage/:org`) are used when it has
 * them; the older user-level usage only when it does not.
 */
export function usePlanUsage(): PlanUsageResult {
  const { overview, usage, plan, planUsage, subscription } = usePlanUsageData();

  const freeFallback = overview.isError && isBillingUnavailable(overview.error);
  const nameLoading =
    plan.isLoading || !overview.isFetched || planUsage.isLoading;

  const planView = useMemo<PlanUsageView>(() => {
    const canonical = canonicalPlan(planUsage.data?.plan);
    const inputs = { overview: overview.data, planRoot: plan.data, canonical };
    const price = planPrice(inputs);
    const nameInputs = { ...inputs, freeFallback, loading: nameLoading };
    return {
      planName: resolvePlanName(nameInputs),
      planKey: resolvePlanKey(nameInputs),
      priceLabel: price.priceLabel,
      billingCycleLabel: price.billingCycleLabel,
      status: planStatusView(subscription.data, price.billingStatus),
    };
  }, [
    planUsage.data,
    overview.data,
    plan.data,
    subscription.data,
    freeFallback,
    nameLoading,
  ]);

  const rows = useMemo(
    () =>
      usageRows({
        meters: planUsage.data?.meters,
        usage: usage.data,
        overviewUsage: asObject(overview.data)?.usage,
      }),
    [planUsage.data, usage.data, overview.data]
  );
  const state = usageBlockState({
    loading: overview.isLoading || usage.isLoading || planUsage.isLoading,
    rows,
    freeFallback,
    failed: overview.isError || usage.isError,
  });

  return { plan: planView, usage: { state, rows } };
}
