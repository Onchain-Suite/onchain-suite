import { isJsonObject } from "@/lib/utils";

import { PLAN_DISPLAY_NAMES } from "@/settings/constants/billing";

/** The first value that is a non-blank string, trimmed; "" when none is. */
export const pickString = (...values: unknown[]): string => {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return "";
};

/**
 * A slug or a display name as one comparable key: "Pay as you go",
 * "pay-as-you-go" and "pay_as_you_go" are all "pay_as_you_go".
 */
export const normalizePlanKey = (raw: string): string =>
  raw
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

/** A catalog slug or a raw name as the name customers see. */
export const displayPlanName = (raw: string): string => {
  const key = normalizePlanKey(raw);
  if (PLAN_DISPLAY_NAMES[key]) return PLAN_DISPLAY_NAMES[key];
  const trimmed = raw.trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
};

export const asObject = (
  value: unknown
): Record<string, unknown> | undefined =>
  isJsonObject(value) ? value : undefined;

/** The parts of the `GET /billing/plan` body the plan is read from. */
export function planRootParts(planRoot: unknown) {
  const root = asObject(planRoot) ?? {};
  return {
    root,
    plan: asObject(root.plan),
    current: asObject(root.currentPlan),
  };
}

/** The `plan` of `GET /billing`, when it is an object. */
export const overviewPlanObject = (overview: unknown) =>
  asObject(asObject(overview)?.plan);

/**
 * Whether `GET /billing` names the plan (as a string, or an object's `name`).
 * When it does not, the dedicated `GET /billing/plan` is asked.
 */
export function overviewNamesPlan(overview: unknown): boolean {
  const root = asObject(overview);
  return Boolean(
    pickString(
      typeof root?.plan === "string" ? root.plan : undefined,
      overviewPlanObject(overview)?.name
    )
  );
}

export interface CanonicalPlan {
  key: string;
  label: string;
  /** Null (not 0) when the field is absent: a $0 base plan is still "$0 / mo". */
  monthlyPrice: number | null;
}

/**
 * The org's own plan from `GET /billing/plan-usage/:org`, the canonical source:
 * the user-level reads can disagree with it after a Stripe subscribe.
 */
export function canonicalPlan(plan: unknown): CanonicalPlan {
  const obj = asObject(plan);
  const key = pickString(obj?.key);
  const price = obj?.monthlyPrice;
  return {
    key,
    label: pickString(obj?.label) || (key ? displayPlanName(key) : ""),
    monthlyPrice:
      typeof price === "number" && Number.isFinite(price) ? price : null,
  };
}

export interface PlanNameInputs {
  overview: unknown;
  /** `GET /billing/plan` body. */
  planRoot: unknown;
  canonical: CanonicalPlan;
  /** The overview failed with "billing is not available". */
  freeFallback: boolean;
  /** Any of the reads that could name the plan is still loading. */
  loading: boolean;
}

/** The plan as the user-level reads name it (a name or a slug), "" if none. */
function userLevelPlan(
  inputs: Pick<PlanNameInputs, "overview" | "planRoot">
): string {
  const overview = asObject(inputs.overview) ?? {};
  const planObject = overviewPlanObject(inputs.overview);
  const {
    root,
    plan: rootPlan,
    current: rootCurrent,
  } = planRootParts(inputs.planRoot);

  return pickString(
    typeof overview.plan === "string" ? overview.plan : undefined,
    planObject?.name,
    planObject?.slug,
    typeof root.plan === "string" ? root.plan : undefined,
    rootPlan?.name,
    rootPlan?.slug,
    rootCurrent?.name,
    rootCurrent?.slug,
    root.name,
    root.slug
  );
}

/**
 * The plan's name: the canonical label, else the name the user-level reads
 * give, else "Free (legacy)" for an org without billing, else "…" while
 * loading. Null when nothing names it: an unknown plan is not presented as one
 * (least of all as pay-as-you-go).
 */
export function resolvePlanName(inputs: PlanNameInputs): string | null {
  if (inputs.canonical.label) return inputs.canonical.label;
  const raw = userLevelPlan(inputs);
  if (raw) return displayPlanName(raw);
  if (inputs.freeFallback) return "Free (legacy)";
  return inputs.loading ? "…" : null;
}

/**
 * The plan's key for logic (not for display): the canonical key, else what the
 * user-level reads name (a slug or a name; compare with `normalizePlanKey`),
 * else "free" for an org without billing. Empty when unknown or loading.
 */
export function resolvePlanKey(inputs: PlanNameInputs): string {
  const raw = inputs.canonical.key || userLevelPlan(inputs);
  if (raw) return raw;
  return inputs.freeFallback ? "free" : "";
}

/**
 * Whether a failed overview read means this org has no billing at all (the
 * legacy free tier), as opposed to a read that merely failed.
 */
export function isBillingUnavailable(error: unknown): boolean {
  const message = error instanceof Error ? error.message : "";
  return message.toLowerCase().includes("billing is not available");
}
