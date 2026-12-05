import { createHash } from "node:crypto";

import { extractBetterAuthSession } from "./cookies";

/** In-process cache of `get-session` answers, shared by the whole proxy. */

export interface CachedSessionResponse {
  at: number;
  status: number;
  json: unknown;
}

export const getSessionCache = new Map<string, CachedSessionResponse>();
export const GET_SESSION_CACHE_TTL_MS = 10_000;
/** Upper bound on entries, so a flood of distinct credentials can't grow it forever. */
export const GET_SESSION_CACHE_MAX_ENTRIES = 1_000;

const digest = (value: string) =>
  createHash("sha256").update(value).digest("base64url");

/**
 * The cache key for one caller's credentials, or `null` when the request
 * carries none.
 *
 * A request with no credentials is never cached: two strangers without
 * cookies look identical, so any key derived from them (it used to be the
 * cookie header's length) can hand one person's session to another. The key
 * hashes the FULL token and session cookie together: a prefix lets two
 * credentials collide, and the session cookie is what the backend actually
 * authenticates when both are present.
 */
export const getSessionCacheKey = (
  cookieHeader: string,
  token: string | null
): string | null => {
  const session = extractBetterAuthSession(cookieHeader);
  if (!token && !session) return null;
  return digest(`t:${token ?? ""}\u0000s:${session ?? ""}`);
};

/** A fresh cached answer for `key`, dropping it once expired. */
export const readCachedSession = (
  key: string | null,
  now: number = Date.now()
): CachedSessionResponse | null => {
  if (key === null) return null;
  const hit = getSessionCache.get(key);
  if (!hit) return null;
  if (now - hit.at > GET_SESSION_CACHE_TTL_MS) {
    getSessionCache.delete(key);
    return null;
  }
  return hit;
};

/** Caches an answer for `key` (no-op without credentials), within the size cap. */
export const writeCachedSession = (
  key: string | null,
  entry: CachedSessionResponse
) => {
  if (key === null) return;
  if (
    !getSessionCache.has(key) &&
    getSessionCache.size >= GET_SESSION_CACHE_MAX_ENTRIES
  ) {
    for (const [k, v] of getSessionCache) {
      if (entry.at - v.at > GET_SESSION_CACHE_TTL_MS) getSessionCache.delete(k);
    }
    // Still full of live entries: evict the oldest (Map keeps insertion order).
    if (getSessionCache.size >= GET_SESSION_CACHE_MAX_ENTRIES) {
      const oldest = getSessionCache.keys().next().value;
      if (oldest !== undefined) getSessionCache.delete(oldest);
    }
  }
  getSessionCache.set(key, entry);
};
