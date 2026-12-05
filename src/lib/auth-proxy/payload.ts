import { isJsonObject } from "@/lib/utils";

/** Pure readers over upstream auth JSON payloads. */

const asString = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

export const normalizeUserFromResponse = (payload: unknown) => {
  const root =
    isJsonObject(payload) && "data" in payload
      ? (payload.data ?? payload)
      : payload;
  if (isJsonObject(root) && "user" in root) return root.user ?? null;
  if (
    isJsonObject(root) &&
    "data" in root &&
    isJsonObject(root.data) &&
    "user" in root.data
  ) {
    return root.data.user ?? null;
  }
  if (isJsonObject(payload) && "user" in payload) return payload.user ?? null;
  return null;
};

/**
 * The session token a sign-in response carries, from any of the shapes the
 * backend has used. Only strings longer than 20 characters count.
 */
export const extractSessionTokenFromResponse = (
  json: unknown
): string | null => {
  const jsonObj = isJsonObject(json) ? json : {};
  const jsonData = isJsonObject(jsonObj.data) ? jsonObj.data : {};
  const jsonSession = isJsonObject(jsonObj.session) ? jsonObj.session : {};
  const jsonDataSession = isJsonObject(jsonData.session)
    ? jsonData.session
    : {};
  const candidates: Array<string | undefined> = [
    asString(jsonObj.token),
    asString(jsonObj.accessToken),
    asString(jsonObj.sessionToken),
    asString(jsonData.token),
    asString(jsonData.accessToken),
    asString(jsonData.sessionToken),
    asString(jsonSession.token),
    asString(jsonDataSession.token),
  ];
  return candidates.find((t) => typeof t === "string" && t.length > 20) ?? null;
};

export const getRedirectUrlFromResponse = (payload: unknown): string | null => {
  const payloadObj = isJsonObject(payload) ? payload : {};
  const redirectObj = isJsonObject(payloadObj.redirect)
    ? payloadObj.redirect
    : null;
  const directCandidates: Array<unknown> = [
    payloadObj.url,
    payloadObj.redirectUrl,
    payloadObj.redirect,
    redirectObj?.url,
    redirectObj?.to,
    redirectObj?.href,
    redirectObj?.location,
  ];
  const direct = directCandidates.find((v) => typeof v === "string") as
    string | undefined;
  if (direct && direct.length > 0) return direct;

  const looksLikeUrl = (v: unknown): v is string =>
    typeof v === "string" && (v.startsWith("http") || v.startsWith("/"));

  const deepFind = (obj: unknown, depth: number): string | null => {
    if (depth < 0) return null;
    if (looksLikeUrl(obj)) return obj;
    if (!isJsonObject(obj)) return null;
    for (const key of [
      "url",
      "href",
      "to",
      "location",
      "redirectUrl",
      "redirectURL",
      "callbackURL",
      "callbackUrl",
    ]) {
      const val = obj[key];
      if (looksLikeUrl(val)) return val;
    }
    for (const val of Object.values(obj)) {
      const found = deepFind(val, depth - 1);
      if (found) return found;
    }
    return null;
  };

  return deepFind(payloadObj.redirect, 2);
};

/** Absolute URLs pass through; relative ones resolve against the base origin. */
export const toAbsoluteUrl = (maybeUrl: string, baseUrl: string): string => {
  try {
    return new URL(maybeUrl).toString();
  } catch {
    const { origin } = new URL(baseUrl);
    return new URL(maybeUrl, origin).toString();
  }
};

export interface VerifyEmailOutcome {
  succeeded: boolean;
  status: number;
  message?: string;
}

/**
 * Reads the verify-email 302. The success path redirects to
 * `/dashboard?verified=true`; the backend names failures in its redirect
 * (verification-redirect.ts): `verified=already` means a used link (409),
 * `status=expired` an expired one (410), anything else is a plain 400.
 */
export const classifyVerifyEmailRedirect = (
  status: number,
  location: string
): VerifyEmailOutcome => {
  const isRedirect = status >= 300 && status < 400;
  const succeeded = isRedirect && /[?&]verified=true(?:&|$)/.test(location);
  if (succeeded) return { succeeded: true, status: 200 };
  const failure = /[?&]verified=already(?:&|$)/.test(location)
    ? {
        status: 409,
        message: "This email is already verified. Sign in to continue.",
      }
    : /[?&]status=expired(?:&|$)/.test(location)
      ? {
          status: 410,
          message: "This verification link has expired. Request a new one.",
        }
      : { status: 400, message: "Verification failed" };
  return { succeeded: false, ...failure };
};
