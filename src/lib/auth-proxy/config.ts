import { pickNonEmpty } from "@/lib/api-proxy/config";

/** Auth proxy configuration: backend base URL, server API key, host checks. */

export const ONCHAIN_BASE_DOMAIN = "onchainsuite.com";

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
