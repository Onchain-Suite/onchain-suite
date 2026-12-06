import type { NextResponse } from "next/server";

import { isAuthCookieName, readSessionCookie } from "@/lib/auth-cookie";

import {
  isLocalhostHostname,
  isOnchainSuiteHostname,
  ONCHAIN_BASE_DOMAIN,
} from "./config";

/** Cookie parsing, Set-Cookie rewriting and the onchain.* mirror cookies. */

export const getSetCookieHeaders = (headers: Headers): string[] => {
  const maybeHeaders = headers as unknown as { getSetCookie?: () => string[] };
  if (typeof maybeHeaders.getSetCookie === "function") {
    return maybeHeaders.getSetCookie();
  }
  const single = headers.get("set-cookie");
  return single ? [single] : [];
};

const readRawCookie = (cookieHeader: string, name: string) => {
  const pairs = cookieHeader
    .split(";")
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .map((p) => {
      const idx = p.indexOf("=");
      if (idx === -1) return [p, ""] as const;
      return [p.slice(0, idx), p.slice(idx + 1)] as const;
    });

  const cookieMap = new Map(pairs);
  return cookieMap.get(name) ?? null;
};

export const extractOnchainToken = (cookieHeader: string): string | null => {
  const raw = readRawCookie(cookieHeader, "onchain.token");
  return raw ? decodeURIComponent(raw) : null;
};

export const extractBetterAuthSession = (
  cookieHeader: string
): string | null => {
  return readSessionCookie(cookieHeader);
};

/**
 * Localhost: drop Domain, force Path=/, and on plain http drop Secure and
 * downgrade SameSite=None to Lax. onchainsuite.com hosts: better-auth cookies
 * (except `__Host-`) get Domain=.onchainsuite.com so subdomains share them.
 */
export const rewriteSetCookieForLocalDev = (
  cookie: string,
  reqUrl: URL
): string => {
  const { hostname } = reqUrl;
  const isLocalhost = isLocalhostHostname(hostname);
  const isOnchainSuiteDomain = isOnchainSuiteHostname(hostname);

  let updated = cookie;

  if (isLocalhost) {
    updated = updated.replace(/;\s*Domain=[^;]+/i, "");
    if (/;\s*Path=/i.test(updated)) {
      updated = updated.replace(/;\s*Path=[^;]+/i, "; Path=/");
    } else {
      updated = `${updated}; Path=/`;
    }

    if (reqUrl.protocol === "http:") {
      updated = updated.replace(/;\s*Secure/gi, "");
      updated = updated.replace(/;\s*SameSite=None/gi, "; SameSite=Lax");
    }

    return updated;
  }

  if (isOnchainSuiteDomain) {
    const name = updated.split("=", 1)[0]?.trim() ?? "";
    const isBetterAuthCookie = isAuthCookieName(name);
    const isHostPrefixed = name.startsWith("__Host-");
    if (isBetterAuthCookie && !isHostPrefixed) {
      updated = updated.replace(/;\s*Domain=[^;]+/i, "");
      updated = `${updated}; Domain=.${ONCHAIN_BASE_DOMAIN}`;
    }
  }

  return updated;
};

/** Appends every upstream Set-Cookie to `response`, rewritten for the host. */
export const forwardSetCookies = (
  response: NextResponse,
  upstreamHeaders: Headers,
  reqUrl: URL
) => {
  for (const cookie of getSetCookieHeaders(upstreamHeaders)) {
    response.headers.append(
      "set-cookie",
      rewriteSetCookieForLocalDev(cookie, reqUrl)
    );
  }
};

/**
 * Attributes of the onchain.* mirror cookies. HttpOnly + SameSite=Lax always;
 * Secure whenever the request came over https, so the token never rides a
 * plain-http request in production (plain-http localhost can't set Secure).
 */
export const mirrorCookieAttributes = (reqUrl: URL) =>
  `Path=/; HttpOnly; SameSite=Lax${reqUrl.protocol === "https:" ? "; Secure" : ""}`;

export const appendOnchainUserCookie = (
  response: NextResponse,
  reqUrl: URL,
  user: unknown,
  token?: string | null
) => {
  const attrs = mirrorCookieAttributes(reqUrl);
  if (token && token.length > 0) {
    response.headers.append(
      "set-cookie",
      `onchain.token=${encodeURIComponent(token)}; ${attrs}`
    );
  }
  if (user) {
    const encoded = encodeURIComponent(
      Buffer.from(JSON.stringify(user), "utf8").toString("base64")
    );
    response.headers.append("set-cookie", `onchain.user=${encoded}; ${attrs}`);
  }
};

export const clearOnchainMirrorCookies = (
  response: NextResponse,
  reqUrl: URL
) => {
  const attrs = mirrorCookieAttributes(reqUrl);
  response.headers.append("set-cookie", `onchain.token=; ${attrs}; Max-Age=0`);
  response.headers.append("set-cookie", `onchain.user=; ${attrs}; Max-Age=0`);
};
