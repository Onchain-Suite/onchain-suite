import { AUTH_ROUTES, PRIVATE_ROUTES } from "@/config/app-routes";

import { safeRedirectPath } from "./safe-redirect";

/**
 * The request header the proxy sets to the page asked for (path plus query),
 * so a server layout, which is not given the URL, can send a signed-out
 * visitor back to that exact page after sign-in. The proxy overwrites any
 * value a client sends.
 */
export const RETURN_PATH_HEADER = "x-ocs-return-path";

/**
 * Sign-in, coming back to `returnPath` afterwards: a deep link such as
 * `/integrations?tab=sources&connect=slack` keeps its whole query. Anything
 * unsafe or missing returns to the dashboard, as before.
 */
export function signinUrlFor(returnPath: string | null | undefined): string {
  const back = safeRedirectPath(returnPath) ?? PRIVATE_ROUTES.DASHBOARD;
  return `${AUTH_ROUTES.LOGIN}?redirectTo=${encodeURIComponent(back)}`;
}
