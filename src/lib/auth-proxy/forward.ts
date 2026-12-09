import { type NextRequest, NextResponse } from "next/server";

import {
  AUTH_FETCH_TIMEOUT_MS,
  AUTH_PROXY_TIMEOUT_MS,
  getBackendBaseUrl,
} from "./config";
import type { AuthProxyContext } from "./context";
import {
  appendOnchainUserCookie,
  clearOnchainMirrorCookies,
  extractOnchainToken,
  forwardSetCookies,
} from "./cookies";
import { handleGetSession, isGetSessionRequest } from "./get-session";
import {
  buildTargetUrl,
  buildUpstreamRequestHeaders,
  isBackendOrigin,
  stripUpstreamResponseHeaders,
  withAuthHeaders,
} from "./headers";
import {
  handleOAuthAuthorize,
  isOAuthAuthorizeRequest,
} from "./oauth-authorize";
import {
  extractSessionTokenFromResponse,
  getRedirectUrlFromResponse,
  normalizeUserFromResponse,
  toAbsoluteUrl,
} from "./payload";
import { getSessionCache } from "./session-cache";
import { handleVerifyEmail, isVerifyEmailRequest } from "./verify-email";

/**
 * Endpoints that establish a session: mirror the session token into the
 * onchain.* cookies just like email sign-in (passkey + 2FA verification
 * complete a sign-in too).
 */
export const isSessionEstablishingRequest = (method: string, path: string[]) =>
  method === "POST" &&
  path.length >= 2 &&
  ((path[0] === "sign-in" && path[1] === "email") ||
    (path[0] === "passkey" && path[1] === "verify-authentication") ||
    (path[0] === "two-factor" &&
      (path[1] === "verify-totp" || path[1] === "verify-backup-code")));

export const isSignOutRequest = (method: string, path: string[]) =>
  method === "POST" &&
  path.length >= 1 &&
  (path[0] === "sign-out" || path[0] === "logout");

/**
 * After a sign-in: mirror the token (and user) into onchain.* cookies, and if
 * the payload names a redirect, fetch it once (manual redirect) to collect any
 * Set-Cookie it issues. Parse failures are swallowed on purpose.
 */
const mirrorSignInSession = async (
  nextResponse: NextResponse,
  upstream: Response,
  responseBody: ArrayBuffer | null,
  ctx: AuthProxyContext
) => {
  const contentType = upstream.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json") || !responseBody) return;
  try {
    const text = new TextDecoder().decode(responseBody);
    const json: unknown = JSON.parse(text);
    const token = extractSessionTokenFromResponse(json);

    if (typeof token === "string" && token.length > 0) {
      appendOnchainUserCookie(
        nextResponse,
        ctx.url,
        normalizeUserFromResponse(json),
        token
      );
    }

    const redirectUrl = getRedirectUrlFromResponse(json);
    if (redirectUrl) {
      try {
        const absoluteUrl = toAbsoluteUrl(redirectUrl, ctx.targetUrl);
        // Only the backend's own origin: anything else is not ours to fetch.
        if (isBackendOrigin(absoluteUrl, ctx.targetUrl)) {
          const redirectRes = await fetch(absoluteUrl, {
            method: "GET",
            headers: {
              "accept-encoding": "identity",
            },
            redirect: "manual",
            cache: "no-store",
            signal: AbortSignal.timeout(AUTH_FETCH_TIMEOUT_MS),
          });
          forwardSetCookies(nextResponse, redirectRes.headers, ctx.url);
        }
      } catch (_e) {
        console.error("Failed to follow redirect", _e);
      }
    }
  } catch (_e) {
    String(_e);
  }
};

const proxyGeneric = async (ctx: AuthProxyContext) => {
  const { req, method, targetUrl, upstreamHeaders, path, url } = ctx;
  const hasBody = !["GET", "HEAD"].includes(method);
  const body = hasBody ? await req.arrayBuffer() : undefined;

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method,
      headers: upstreamHeaders,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(AUTH_PROXY_TIMEOUT_MS),
    });
  } catch {
    return NextResponse.json(
      {
        error: "upstream_unreachable",
        message: "Authentication service is unavailable",
      },
      { status: 502 }
    );
  }

  const isSignIn = isSessionEstablishingRequest(method, path);
  const isSignOut = isSignOutRequest(method, path);

  const responseHeaders = stripUpstreamResponseHeaders(upstream.headers);
  const responseBody =
    upstream.status === 204 ? null : await upstream.arrayBuffer();

  const nextResponse = new NextResponse(responseBody, {
    status: upstream.status,
    headers: responseHeaders,
  });

  forwardSetCookies(nextResponse, upstream.headers, url);

  if (isSignIn) {
    await mirrorSignInSession(nextResponse, upstream, responseBody, ctx);
  }

  if (isSignOut) {
    clearOnchainMirrorCookies(nextResponse, url);
    getSessionCache.clear();
  }

  return nextResponse;
};

/** Proxies one `/api/v1/auth/*` request to the backend. */
export const forwardAuthRequest = async (
  req: NextRequest,
  path: string[],
  overrideMethod?: string
) => {
  const url = new URL(req.url);
  const targetUrl = buildTargetUrl(getBackendBaseUrl(), path, url.search);
  const method = (overrideMethod ?? req.method).toUpperCase();
  const headers = buildUpstreamRequestHeaders(req.headers, url);

  const cookieHeader = req.headers.get("cookie") ?? "";
  const onchainToken = extractOnchainToken(cookieHeader);
  const upstreamHeaders = withAuthHeaders(headers, onchainToken, cookieHeader);

  const ctx: AuthProxyContext = {
    req,
    path,
    method,
    url,
    targetUrl,
    cookieHeader,
    onchainToken,
    upstreamHeaders,
  };

  if (isGetSessionRequest(method, path)) {
    const res = await handleGetSession(ctx);
    if (res) return res;
  }

  if (isVerifyEmailRequest(method, path)) {
    return handleVerifyEmail(ctx);
  }

  if (isOAuthAuthorizeRequest(method, path)) {
    return handleOAuthAuthorize(ctx);
  }

  return proxyGeneric(ctx);
};
