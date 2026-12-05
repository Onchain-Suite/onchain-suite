import { NextResponse } from "next/server";

import { getBackendBaseUrl } from "./config";
import type { AuthProxyContext } from "./context";
import {
  appendOnchainUserCookie,
  extractBetterAuthSession,
  forwardSetCookies,
} from "./cookies";
import { stripUpstreamResponseHeaders, withAuthHeaders } from "./headers";
import { normalizeUserFromResponse } from "./payload";
import {
  GET_SESSION_CACHE_TTL_MS,
  getSessionCache,
  getSessionCacheKey,
} from "./session-cache";

export const isGetSessionRequest = (method: string, path: string[]) =>
  method === "GET" && path.length === 1 && path[0] === "get-session";

/**
 * Why `get-session` came back without a session.
 *
 * Four different causes collapsed into a body of `null`: no cookie was sent,
 * the backend rejected the cookie it was sent, the backend was unreachable, or
 * the profile fallback also came back empty. From the browser they are
 * identical, so "No active session found. Please sign in again." was the only
 * thing anyone could report - and it is the one sentence that fits all four.
 *
 * A response HEADER rather than a body field: better-auth parses the body and
 * an extra key risks confusing its client, whereas a header is inert to every
 * consumer and visible in the Network tab, which is where someone debugging
 * this is already looking.
 */
const withSessionMiss = (res: NextResponse, reason: string) => {
  res.headers.set("x-session-miss", reason);
  return res;
};

interface BuildFallbackSessionResponseParams {
  backendBase: string;
  cookieHeader: string;
  onchainToken: string | null;
  onchainUser: unknown | null;
  cacheKey: string;
}

const buildFallbackSessionResponse = async (
  args: BuildFallbackSessionResponseParams
) => {
  const profileTry = await fetch(`${args.backendBase}/user/profile`, {
    method: "GET",
    headers: withAuthHeaders(
      new Headers(),
      args.onchainToken,
      args.cookieHeader
    ),
    cache: "no-store",
  }).catch(() => null);

  if (profileTry?.ok) {
    const profileJson = await profileTry.json().catch(() => null);
    const user = normalizeUserFromResponse(profileJson);
    if (user) {
      const json = {
        session: args.onchainToken ? { token: args.onchainToken } : {},
        user,
      };
      const res = NextResponse.json(
        {
          ...json,
        },
        { status: 200 }
      );
      appendOnchainUserCookie(res, user, args.onchainToken);
      res.headers.set("cache-control", "private, max-age=10");
      getSessionCache.set(args.cacheKey, { at: Date.now(), status: 200, json });
      return res;
    }
  }

  if (args.onchainUser) {
    const json = {
      session: args.onchainToken ? { token: args.onchainToken } : {},
      user: args.onchainUser,
    };
    const res = NextResponse.json(
      {
        ...json,
      },
      { status: 200 }
    );
    res.headers.set("cache-control", "private, max-age=10");
    getSessionCache.set(args.cacheKey, { at: Date.now(), status: 200, json });
    return res;
  }

  return null;
};

/**
 * Serves `GET get-session`. Returns `null` when the upstream answered non-OK
 * and no fallback session could be built: the caller then falls through to
 * the generic proxy path (which re-requests the target), exactly as before.
 */
export const handleGetSession = async (
  ctx: AuthProxyContext
): Promise<NextResponse | null> => {
  const { cookieHeader, onchainToken, onchainUser, upstreamHeaders, url } = ctx;
  const cacheKey = getSessionCacheKey(cookieHeader, onchainToken);
  const cached = getSessionCache.get(cacheKey);
  if (cached && Date.now() - cached.at <= GET_SESSION_CACHE_TTL_MS) {
    const res = NextResponse.json(cached.json, { status: cached.status });
    res.headers.set("cache-control", "private, max-age=10");
    return res;
  }

  const backendBase = getBackendBaseUrl();
  let upstream: Response;
  try {
    // Bounded. This is the first request of every page load, and a server
    // component awaits it, so an unbounded stall here holds the whole RSC
    // render on `loading.tsx` until the user refreshes. The catch below
    // already turns a failure into a clean 502 "session miss", so a timeout
    // degrades to "not signed in" - recoverable - instead of hanging.
    //
    // 8s matches `fetchWithTimeout`'s default and the budget the caller in
    // auth-session.ts allows; the backend answers this in ~0.5s, so anything
    // near the cap is a stall rather than slowness.
    upstream = await fetch(`${backendBase}/auth/get-session`, {
      method: "GET",
      headers: upstreamHeaders,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return withSessionMiss(
      NextResponse.json(
        {
          error: "upstream_unreachable",
          message: "Authentication service is unavailable",
        },
        { status: 502 }
      ),
      "upstream-unreachable"
    );
  }

  const fallbackArgs: BuildFallbackSessionResponseParams = {
    backendBase,
    cookieHeader,
    onchainToken,
    onchainUser,
    cacheKey,
  };

  if (!upstream.ok) {
    return buildFallbackSessionResponse(fallbackArgs);
  }

  const responseHeaders = stripUpstreamResponseHeaders(upstream.headers);
  const contentType = responseHeaders.get("content-type") ?? "";
  const canJson = contentType.includes("application/json");
  if (canJson) {
    const json = await upstream.json().catch(() => null);
    const user = normalizeUserFromResponse(json);
    if (!user) {
      const fallback = await buildFallbackSessionResponse(fallbackArgs);
      if (fallback) return fallback;
    }
    const res = NextResponse.json(json, { status: upstream.status });
    if (!user) {
      // The cookie header tells these two apart, and they need opposite
      // responses: send the user to sign in, or go and look at why a
      // present cookie was refused.
      withSessionMiss(
        res,
        extractBetterAuthSession(cookieHeader)
          ? "cookie-rejected-by-backend"
          : "no-session-cookie-sent"
      );
    }
    forwardSetCookies(res, upstream.headers, url);
    if (user) appendOnchainUserCookie(res, user, onchainToken);
    res.headers.set("cache-control", "private, max-age=10");
    if (user) {
      getSessionCache.set(cacheKey, {
        at: Date.now(),
        status: upstream.status,
        json,
      });
    }
    return res;
  }

  const body = upstream.status === 204 ? null : await upstream.arrayBuffer();
  const nextResponse = new NextResponse(body, {
    status: upstream.status,
    headers: responseHeaders,
  });
  forwardSetCookies(nextResponse, upstream.headers, url);
  return nextResponse;
};
