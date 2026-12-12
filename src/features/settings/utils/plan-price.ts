import type { CanonicalPlan } from "@/settings/utils/plan-name";
import {
  asObject,
  overviewPlanObject,
  pickString,
  planRootParts,
} from "@/settings/utils/plan-name";

export interface PlanPriceInputs {
  overview: unknown;
  /** `GET /billing/plan` body. */
  planRoot: unknown;
  canonical: CanonicalPlan;
}

export interface PlanPrice {
  /** Null when no price is known: rendered as a dash. */
  priceLabel: string | null;
  /** Null when no cycle is known: rendered as a dash. */
  billingCycleLabel: string | null;
  /** The overview's own status, "" when it has none. */
  billingStatus: string;
}

/**
 * Price, billing cycle and legacy status of the plan. A canonical plan wins
 * (and bills monthly); otherwise the user-level reads are used. A canonical
 * $0 price is a price: "$0 / mo", never the stale user-level one.
 */
export function planPrice({
  overview,
  planRoot,
  canonical,
}: PlanPriceInputs): PlanPrice {
  const overviewObj = asObject(overview) ?? {};
  const planObject = overviewPlanObject(overview);
  const { plan: rootPlan, current: rootCurrent } = planRootParts(planRoot);

  const billingStatus = pickString(overviewObj.status, planObject?.status);
  const billingCycle = pickString(
    overviewObj.billingCycle,
    planObject?.interval
  );
  const rawPrice = pickString(
    typeof overviewObj.price === "string" ? overviewObj.price : undefined,
    typeof planObject?.price === "string" ? planObject.price : undefined,
    typeof planObject?.price === "number"
      ? String(planObject.price)
      : undefined,
    typeof rootPlan?.price === "string" ? rootPlan.price : undefined,
    typeof rootCurrent?.price === "string" ? rootCurrent.price : undefined
  );
  const cycle = billingCycle.toLowerCase();
  const intervalLabel =
    cycle.startsWith("year") || cycle === "annual" ? "yr" : "mo";

  const priceLabel =
    canonical.monthlyPrice !== null
      ? `$${canonical.monthlyPrice} / mo`
      : rawPrice
        ? rawPrice.startsWith("$")
          ? rawPrice
          : `$${rawPrice} / ${intervalLabel}`
        : null;
  // Suite/Send subscriptions bill monthly; show that whenever we have a plan.
  const billingCycleLabel = canonical.label
    ? "Monthly"
    : billingCycle
      ? billingCycle.charAt(0).toUpperCase() + billingCycle.slice(1)
      : null;

  return { priceLabel, billingCycleLabel, billingStatus };
}
