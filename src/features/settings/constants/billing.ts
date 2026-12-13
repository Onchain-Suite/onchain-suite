/** The billing tab of the settings page; hosted pages return here. */
export const BILLING_TAB_HREF = "/settings?tab=billing";

/**
 * Read options of the user-level billing reads (`GET /billing`,
 * `GET /billing/usage`): fetched once, kept, never refetched on mount, focus
 * or reconnect.
 */
export const USER_BILLING_QUERY_OPTIONS = {
  retry: false,
  staleTime: 5 * 60 * 1000,
  gcTime: 15 * 60 * 1000,
  refetchOnMount: false,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
} as const;

/** The catalog keys of the pay-as-you-go plan, normalised (see `normalizePlanKey`). */
export const PAYG_PLAN_KEYS: readonly string[] = ["payg", "pay_as_you_go"];

/** Catalog slugs to display names (docs/backend.md 2026-07-25 lineup). */
export const PLAN_DISPLAY_NAMES: Record<string, string> = {
  payg: "Pay as you go",
  pay_as_you_go: "Pay as you go",
  launch: "Launch",
  growth: "Growth",
  pro: "Pro",
  free: "Free (legacy)",
  starter: "Starter (legacy)",
  pro_plus: "Pro Plus (legacy)",
};
