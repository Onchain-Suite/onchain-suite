import { isJsonObject } from "@/lib/utils";

import type { ContactPricing, ContactPricingAnchor } from "../contracts";
import { pickPlanString } from "./plan-catalog";

/** A finite number from a number or numeric string; null, "", booleans, NaN and the rest are unknown, never 0. */
export const num = (v: unknown): number | null => {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim().length > 0) {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

const normalizeAnchor = (raw: unknown): ContactPricingAnchor | null => {
  if (!isJsonObject(raw)) return null;
  const contacts = num(raw.contacts ?? raw.limit ?? raw.size);
  const monthlyPrice = num(raw.monthlyPrice ?? raw.price ?? raw.amount);
  if (contacts === null || monthlyPrice === null) return null;
  return {
    plan:
      pickPlanString(
        raw.plan,
        raw.slug,
        raw.id,
        raw.planLabel
      )?.toLowerCase() ?? "",
    planLabel:
      pickPlanString(raw.planLabel, raw.label, raw.name, raw.plan) ?? "",
    contacts,
    monthlyPrice,
    annualPrice: num(raw.annualPrice),
  };
};

/** Normalize the contact-pricing payload defensively (tolerates missing fields). */
export const normalizeContactPricing = (payload: unknown): ContactPricing => {
  const root = isJsonObject(payload)
    ? ((payload.data ?? payload) as Record<string, unknown>)
    : {};
  const q = isJsonObject(root.quote) ? root.quote : {};
  const anchors = Array.isArray(root.anchors)
    ? root.anchors
        .map(normalizeAnchor)
        .filter((a): a is ContactPricingAnchor => a !== null)
    : [];
  const contacts = num(q.contacts);
  const monthlyPrice = num(q.monthlyPrice ?? q.price);
  const usable =
    contacts !== null && monthlyPrice !== null && monthlyPrice >= 0;
  return {
    // A quote without a real price is unknown (null), never a $0 quote.
    quote: usable
      ? {
          contacts,
          monthlyPrice,
          annualPrice: num(q.annualPrice),
          plan:
            pickPlanString(q.plan, q.slug, q.planLabel)?.toLowerCase() ?? "",
          planLabel: pickPlanString(q.planLabel, q.label, q.plan) ?? "",
          isNamedTier: q.isNamedTier === true,
          nextTier: normalizeAnchor(q.nextTier),
          marginalRate: num(q.marginalRate),
        }
      : null,
    anchors,
  };
};

/**
 * The Suite tier reference stops (docs/pricing.md v4.2): the labelled marks under
 * the slider and the onboarding tier chips. These are shelf prices at the named
 * contact counts, not an interpolated quote: a price between anchors always comes
 * from `GET /billing/quote`, and when that fails the UI shows it as unknown.
 */
export const SUITE_TIER_ANCHORS: ContactPricingAnchor[] = [
  { plan: "launch", planLabel: "Launch", contacts: 2_500, monthlyPrice: 39 },
  { plan: "growth", planLabel: "Growth", contacts: 25_000, monthlyPrice: 349 },
  { plan: "pro", planLabel: "Pro", contacts: 75_000, monthlyPrice: 1_622 },
];
