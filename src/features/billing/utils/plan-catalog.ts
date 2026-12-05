import { isJsonObject } from "@/lib/utils";

import type { BillingPlan } from "../contracts";

export const pickPlanString = (...values: unknown[]): string | undefined => {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return undefined;
};

const pickPlanPrice = (...values: unknown[]): string | number | undefined => {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim().length > 0) return value;
  }
  return undefined;
};

/** Known catalog limit keys → short human-readable feature lines. */
const describePlanLimits = (limits: unknown): string[] => {
  if (!isJsonObject(limits)) return [];
  const out: string[] = [];
  const add = (key: string, format: (n: number) => string) => {
    const raw = limits[key];
    if (typeof raw === "number" && Number.isFinite(raw)) out.push(format(raw));
    else if (raw === null) out.push(format(Number.POSITIVE_INFINITY));
  };
  const count = (n: number) =>
    Number.isFinite(n) ? n.toLocaleString() : "Unlimited";
  add("contacts", (n) => `${count(n)} contacts`);
  add("emailsPerMonth", (n) => `${count(n)} messages / month`);
  add("seats", (n) => `${count(n)} team seats`);
  add("automations", (n) => `${count(n)} automations`);
  add("aiCredits", (n) => `${count(n)} AI credits / month`);
  return out;
};

/**
 * Normalize GET /billing/plans into a predictable BillingPlan[] regardless of
 * response nesting (root array, {plans}, {items}, {data}) and field naming
 * (price/priceUsd/amount/monthlyPrice, interval/cycle). Prices shown in the
 * UI come from here - no hardcoded catalog when the backend answers.
 */
export const normalizeBillingPlans = (payload: unknown): BillingPlan[] => {
  const root =
    isJsonObject(payload) && !Array.isArray(payload)
      ? (payload.plans ?? payload.items ?? payload.data ?? payload)
      : payload;
  const list = Array.isArray(root) ? root : [];

  return list
    .map((raw): BillingPlan | null => {
      if (!isJsonObject(raw)) return null;
      const name = pickPlanString(raw.name, raw.title, raw.plan, raw.slug);
      if (!name) return null;
      const features = Array.isArray(raw.features)
        ? raw.features.filter((f): f is string => typeof f === "string")
        : describePlanLimits(raw.limits);
      return {
        ...raw,
        name,
        slug: pickPlanString(raw.slug, raw.id, raw.plan)?.toLowerCase(),
        description: pickPlanString(raw.description, raw.tagline),
        price: pickPlanPrice(
          raw.price,
          raw.priceUsd,
          raw.monthlyPrice,
          raw.priceMonthly,
          raw.amount
        ),
        interval:
          pickPlanString(raw.interval, raw.cycle, raw.billingCycle)?.replace(
            /ly$/,
            ""
          ) ?? "month",
        features,
      };
    })
    .filter((plan): plan is BillingPlan => plan !== null);
};
