import type { IdentitySecretStatus } from "./inapp-identity";
import type { InAppStatus } from "./inapp-status";

/** True when either environment has a publishable key. */
export const hasPublishableKeys = (
  keys: InAppStatus["publishableKeys"]
): boolean => Boolean(keys.production) || Boolean(keys.test);

/** True when a user signing secret exists in any environment. */
export const isIdentityConfigured = (
  status: IdentitySecretStatus | undefined
): boolean =>
  status?.production.configured === true ||
  status?.development.configured === true;

export const keysSummary = (hasKeys: boolean): string =>
  hasKeys ? "Publishable keys configured" : "Publishable keys unavailable";

export const originsSummary = (count: number): string =>
  `${count} origin${count === 1 ? "" : "s"} configured`;

export const identitySummary = (configured: boolean): string =>
  configured ? "User signing secret configured" : "No user signing secret yet";
