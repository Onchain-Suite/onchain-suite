import { extractBetterAuthSession } from "./cookies";

/** In-process cache of `get-session` answers, shared by the whole proxy. */

export interface CachedSessionResponse {
  at: number;
  status: number;
  json: unknown;
}

export const getSessionCache = new Map<string, CachedSessionResponse>();
export const GET_SESSION_CACHE_TTL_MS = 10_000;

export const getSessionCacheKey = (
  cookieHeader: string,
  token: string | null
) => {
  if (token) return `t:${token.slice(0, 32)}`;
  const session = extractBetterAuthSession(cookieHeader);
  if (session) return `s:${session.slice(0, 32)}`;
  return `c:${cookieHeader.length}`;
};
