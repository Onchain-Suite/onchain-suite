/**
 * The "this browser has finished onboarding" cookie.
 *
 * Set when onboarding completes (see features/onboarding/utils/completion.ts)
 * and read by the dashboard guard (lib/guard/auth.guard.tsx), which skips its
 * org lookup when it is present. It belongs to the BROWSER, not the account,
 * so it must be cleared on sign-out: otherwise the next account to sign in on
 * the same browser inherits it, skips the org check and, with no org, lands
 * on an empty dashboard instead of onboarding.
 */
export const ONBOARDING_COMPLETE_COOKIE = "onchain.onboardingComplete";

/** Removes the cookie from this browser. Safe to call when it is not set. */
export function clearOnboardingCompleteCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${ONBOARDING_COMPLETE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}
