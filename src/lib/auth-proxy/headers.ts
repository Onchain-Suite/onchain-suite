import {
  getBackendApiKey,
  getBackendBaseUrl,
  isLocalhostHostname,
  isOnchainSuiteHostname,
} from "./config";
import { extractBetterAuthSession } from "./cookies";

/** Upstream URL building and request/response header shaping. */

/** `organization/*` goes to the backend's organization plugin, else `auth/*`. */
export const buildTargetUrl = (
  backendBaseUrl: string,
  path: string[],
  search: string
) => {
  const isOrganizationPlugin = path.length >= 1 && path[0] === "organization";
  return isOrganizationPlugin
    ? `${backendBaseUrl}/organization/${path.slice(1).join("/")}${search}`
    : `${backendBaseUrl}/auth/${path.join("/")}${search}`;
};

/**
 * Copies the browser's headers minus hop-by-hop ones, and rewrites Origin and
 * Referer: localhost keeps its own origin; onchainsuite.com hosts present the
 * backend origin; any other host keeps its own origin.
 */
export const buildUpstreamRequestHeaders = (
  requestHeaders: Headers,
  reqUrl: URL
) => {
  const headers = new Headers(requestHeaders);
  headers.delete("host");
  headers.delete("connection");
  headers.delete("content-length");
  headers.delete("accept-encoding");
  const backendOrigin = new URL(getBackendBaseUrl()).origin;
  const requestOrigin = reqUrl.origin;
  const isOnchainSuiteDomain = isOnchainSuiteHostname(reqUrl.hostname);
  const isLocalhost = isLocalhostHostname(reqUrl.hostname);
  const upstreamOrigin = isOnchainSuiteDomain ? backendOrigin : requestOrigin;
  headers.set("origin", isLocalhost ? requestOrigin : upstreamOrigin);
  headers.set("referer", `${isLocalhost ? requestOrigin : upstreamOrigin}/`);
  return headers;
};

/**
 * Sets the Cookie header, a Bearer token from onchain.token only when there is
 * no better-auth session cookie and no Authorization already, and the server
 * API key when not already present.
 */
export const withAuthHeaders = (
  base: Headers,
  token: string | null,
  cookieHeader: string
) => {
  const headers = new Headers(base);
  if (cookieHeader) headers.set("Cookie", cookieHeader);
  const hasBetterAuthSession = Boolean(extractBetterAuthSession(cookieHeader));
  if (token && !hasBetterAuthSession && !headers.has("authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const apiKey = getBackendApiKey();
  if (apiKey && !headers.has("x-api-key")) {
    headers.set("x-api-key", apiKey);
  }
  return headers;
};

/** Upstream response headers minus hop-by-hop, encoding and Set-Cookie. */
export const stripUpstreamResponseHeaders = (upstreamHeaders: Headers) => {
  const responseHeaders = new Headers(upstreamHeaders);
  responseHeaders.delete("connection");
  responseHeaders.delete("transfer-encoding");
  responseHeaders.delete("content-length");
  responseHeaders.delete("content-encoding");
  responseHeaders.delete("set-cookie");
  return responseHeaders;
};
