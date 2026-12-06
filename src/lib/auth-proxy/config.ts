import { pickNonEmpty } from "@/lib/api-proxy/config";

/** Auth proxy configuration: backend base URL, server API key, host checks. */

export const ONCHAIN_BASE_DOMAIN = "onchainsuite.com";

/**
 * Every upstream call is bounded (CLAUDE.md 1.4). Session, profile, verify and
 * redirect reads answer in well under a second, so 8s means a stall.
 */
export const AUTH_FETCH_TIMEOUT_MS = 8_000;
/** Sign-in, sign-up and the rest may do real work (hashing, sending mail). */
export const AUTH_PROXY_TIMEOUT_MS = 15_000;

export const getBackendBaseUrl = () => {
  const devDefault = "http://127.0.0.1:3333/api/v1";
  const prodDefault = "https://api.onchainsuite.com/api/v1";
  const backendUrl = pickNonEmpty(
    process.env.BACKEND_URL,
    process.env.NEXT_PUBLIC_BACKEND_URL,
    process.env.NODE_ENV === "production" ? prodDefault : devDefault
  );
  return backendUrl.replace(/\/$/, "");
};

export const getBackendApiKey = () => {
  return pickNonEmpty(
    process.env.BACKEND_API_KEY,
    process.env.NEXT_PUBLIC_BACKEND_API_KEY,
    process.env.NEXT_PUBLIC_API_KEY
  );
};

export const isLocalhostHostname = (hostname: string) =>
  hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";

export const isOnchainSuiteHostname = (hostname: string) =>
  hostname === ONCHAIN_BASE_DOMAIN ||
  hostname.endsWith(`.${ONCHAIN_BASE_DOMAIN}`);
