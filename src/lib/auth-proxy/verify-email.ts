import { NextResponse } from "next/server";

import { AUTH_FETCH_TIMEOUT_MS } from "./config";
import type { AuthProxyContext } from "./context";
import { forwardSetCookies } from "./cookies";
import { classifyVerifyEmailRedirect } from "./payload";

export const isVerifyEmailRequest = (method: string, path: string[]) =>
  method === "GET" && path.length === 1 && path[0] === "verify-email";

/**
 * `verify-email` is a GET the backend answers with a 302 that CARRIES the
 * session cookie (it auto-logs the user in on a valid token). The default
 * server-side fetch FOLLOWS that redirect, and a followed redirect's
 * intermediate Set-Cookie is dropped by fetch - so the browser never received
 * the session cookie and the very next screen reported "No active session
 * found. Please sign in again." on the onboarding step. (Google OAuth was
 * unaffected: it completes via a top-level browser navigation, not this
 * proxied XHR.) Fetch with redirect:"manual" so we can read the 302 itself,
 * forward its Set-Cookie to the browser, and answer the client's fetch with a
 * plain status it can branch on - the verify page keeps its own
 * success / redirectTo / resend handling.
 */
export const handleVerifyEmail = async (
  ctx: AuthProxyContext
): Promise<NextResponse> => {
  let upstream: Response;
  try {
    upstream = await fetch(ctx.targetUrl, {
      method: "GET",
      headers: ctx.upstreamHeaders,
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(AUTH_FETCH_TIMEOUT_MS),
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Authentication service is unavailable" },
      { status: 502 }
    );
  }

  // Branch on the redirect target rather than the mere presence of a cookie,
  // which is more explicit about what "succeeded" means.
  const location = upstream.headers.get("location") ?? "";
  const outcome = classifyVerifyEmailRedirect(upstream.status, location);

  const res = NextResponse.json(
    outcome.succeeded
      ? { success: true }
      : { success: false, message: outcome.message },
    { status: outcome.status }
  );
  // THE FIX: forward the session cookie the backend set on the 302 so it
  // actually lands in the browser (rewritten to the cross-subdomain Domain in
  // prod, host-only for local dev), exactly as the sign-in path does.
  forwardSetCookies(res, upstream.headers, ctx.url);
  return res;
};
