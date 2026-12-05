import { isJsonObject } from "@/lib/utils";

import type { ContactPricing, ContactPricingAnchor } from "../contracts";
import { pickPlanString } from "./plan-catalog";

export const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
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
  return {
    quote: {
      contacts: num(q.contacts) ?? 0,
      monthlyPrice: num(q.monthlyPrice ?? q.price) ?? 0,
      annualPrice: num(q.annualPrice),
      plan: pickPlanString(q.plan, q.slug, q.planLabel)?.toLowerCase() ?? "",
      planLabel: pickPlanString(q.planLabel, q.label, q.plan) ?? "",
      isNamedTier: q.isNamedTier === true,
      nextTier: normalizeAnchor(q.nextTier),
      marginalRate: num(q.marginalRate),
    },
    anchors,
  };
};

/**
 * The Suite contact curve (docs/pricing.md v4.2, SSOT), used ONLY as a fallback
 * when `GET /billing/contact-pricing` is not yet deployed on the connected
 * backend. Suite = ($16 + $13.30 x contacts/1,000) x tier multiplier
 * (Launch 0.79 / Growth 1.00 / Pro 1.60), so each tier at its reference contact
 * count reproduces its shelf price - Launch $39 @ 2,500, Growth $349 @ 25,000,
 * Pro $1,622 @ 75,000. Within a band the price scales at the tier's marginal
 * rate ($13.30/1,000 x multiplier) and entitlements come from the lower tier
 * (11,000 contacts stays on Launch). Guidance only: the real endpoint wins the
 * moment it exists, and the charged amount is always resolved at checkout.
 */
export const FALLBACK_PRICING_ANCHORS: ContactPricingAnchor[] = [
  { plan: "launch", planLabel: "Launch", contacts: 2_500, monthlyPrice: 39 },
  { plan: "growth", planLabel: "Growth", contacts: 25_000, monthlyPrice: 349 },
  { plan: "pro", planLabel: "Pro", contacts: 75_000, monthlyPrice: 1_622 },
];
// Marginal $/contact per band = $13.30/1,000 x tier multiplier:
// Launch (0.79) -> 0.0105, Growth (1.00) -> 0.0133, Pro (1.60, continues above
// its reference) -> 0.0213.
const FALLBACK_BAND_RATES = [0.0105, 0.0133, 0.0213];

export const computeFallbackContactPricing = (
  contacts: number
): ContactPricing => {
  const anchors = FALLBACK_PRICING_ANCHORS;
  const n = Math.max(0, Math.round(Number.isFinite(contacts) ? contacts : 0));
  const isNamedTier = anchors.some((a) => a.contacts === n);
  // Below the entry tier, the entry price applies (you cannot buy less).
  if (n <= anchors[0].contacts) {
    return {
      quote: {
        contacts: n,
        monthlyPrice: anchors[0].monthlyPrice,
        annualPrice: null,
        plan: anchors[0].plan,
        planLabel: anchors[0].planLabel,
        isNamedTier: n === anchors[0].contacts,
        nextTier: anchors[1] ?? null,
        marginalRate: FALLBACK_BAND_RATES[0],
      },
      anchors,
    };
  }
  let lowerIdx = anchors.length - 1;
  for (let i = 0; i < anchors.length - 1; i += 1) {
    if (n < anchors[i + 1].contacts) {
      lowerIdx = i;
      break;
    }
  }
  const lower = anchors[lowerIdx];
  const rate =
    FALLBACK_BAND_RATES[Math.min(lowerIdx, FALLBACK_BAND_RATES.length - 1)];
  const monthly = Math.round(lower.monthlyPrice + (n - lower.contacts) * rate);
  return {
    quote: {
      contacts: n,
      monthlyPrice: monthly,
      annualPrice: null,
      // Entitlements come from the LOWER anchor: at 11,000 you get Launch.
      plan: lower.plan,
      planLabel: lower.planLabel,
      isNamedTier,
      nextTier: anchors[lowerIdx + 1] ?? null,
      marginalRate: rate,
    },
    anchors,
  };
};
