import { formatUsd } from "@/utils/number-format";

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

type PriceInterval = "mo" | "yr";

/** "mo" or "yr" for a billing cycle or interval the data names; else null. */
function intervalOf(cycle: string): PriceInterval | null {
  const c = cycle.trim().toLowerCase();
  if (c.startsWith("year") || c === "annual" || c === "yr") return "yr";
  if (c.startsWith("month") || c === "mo") return "mo";
  return null;
}

// "49", "$1,299" or "$99 / month": a number, an optional "$", an optional
// interval. Anything else is not a price we can vouch for.
const PRICE_TEXT =
  /^\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*(?:\/\s*([a-z]+))?$/i;

/** The amount and any interval of a price string; null if it is not a price. */
function parsePriceText(
  raw: string
): { amount: number; interval: PriceInterval | null } | null {
  const match = PRICE_TEXT.exec(raw.trim());
  if (!match) return null;
  const amount = Number(`${match[1].replace(/,/g, "")}${match[2] ?? ""}`);
  if (!Number.isFinite(amount)) return null;
  if (match[3] === undefined) return { amount, interval: null };
  const interval = intervalOf(match[3]);
  return interval ? { amount, interval } : null;
}

const withInterval = (amount: number, interval: PriceInterval | null) =>
  interval ? `${formatUsd(amount)} / ${interval}` : formatUsd(amount);

/**
 * Price, billing cycle and legacy status of the plan. A canonical plan wins
 * (and bills monthly); otherwise the user-level reads are used. A canonical
 * $0 price is a price: "$0.00 / mo", never the stale user-level one. Amounts go
 * through the shared USD formatter; a text that is not a number is unknown
 * (null), never prefixed with "$". The interval shown is the one the data
 * names (in the price text, else the billing cycle), never a guess.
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
  const parsed = rawPrice ? parsePriceText(rawPrice) : null;
  const priceLabel =
    canonical.monthlyPrice !== null
      ? withInterval(canonical.monthlyPrice, "mo")
      : parsed
        ? withInterval(
            parsed.amount,
            parsed.interval ?? intervalOf(billingCycle)
          )
        : null;
  // Suite/Send subscriptions bill monthly; show that whenever we have a plan.
  const billingCycleLabel = canonical.label
    ? "Monthly"
    : billingCycle
      ? billingCycle.charAt(0).toUpperCase() + billingCycle.slice(1)
      : null;

  return { priceLabel, billingCycleLabel, billingStatus };
}
