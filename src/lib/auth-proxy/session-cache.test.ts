/**
 * @vitest-environment node
 */
import { beforeEach, describe, expect, it } from "vitest";

import { SESSION_COOKIE_NAME } from "@/lib/auth-cookie";

import {
  GET_SESSION_CACHE_MAX_ENTRIES,
  GET_SESSION_CACHE_TTL_MS,
  getSessionCache,
  getSessionCacheKey,
  readCachedSession,
  writeCachedSession,
} from "./session-cache";

const entry = (at: number, id = "u") => ({
  at,
  status: 200,
  json: { user: { id } },
});

beforeEach(() => {
  getSessionCache.clear();
});

describe("getSessionCacheKey", () => {
  it("is null without a token or session cookie, whatever else is sent", () => {
    expect(getSessionCacheKey("", null)).toBeNull();
    expect(getSessionCacheKey("theme=dark; lang=en", null)).toBeNull();
    // Two strangers with equally long, credential-free cookie headers: the
    // old key (`c:<length>`) made these the same entry.
    expect(getSessionCacheKey("aaaa=1", null)).toBeNull();
    expect(getSessionCacheKey("bbbb=2", null)).toBeNull();
    // A forged identity cookie is not a credential.
    expect(getSessionCacheKey("onchain.user=eyJpZCI6ImFkbWluIn0", null)).toBe(
      null
    );
  });

  it("separates tokens that share a long prefix", () => {
    const prefix = "x".repeat(40);
    expect(getSessionCacheKey("", `${prefix}-alice`)).not.toBe(
      getSessionCacheKey("", `${prefix}-bob`)
    );
  });

  it("separates the same token paired with different session cookies", () => {
    const a = getSessionCacheKey(`${SESSION_COOKIE_NAME}=sess-a`, "tok");
    const b = getSessionCacheKey(`${SESSION_COOKIE_NAME}=sess-b`, "tok");
    const none = getSessionCacheKey("", "tok");
    expect(new Set([a, b, none]).size).toBe(3);
  });

  it("keys a session cookie without a token", () => {
    expect(getSessionCacheKey(`${SESSION_COOKIE_NAME}=s1`, null)).toEqual(
      expect.any(String)
    );
  });

  it("is stable for the same credentials and never contains them", () => {
    const secret = "super-secret-token-value";
    const key = getSessionCacheKey("", secret);
    expect(key).toBe(getSessionCacheKey("", secret));
    expect(key).not.toContain(secret);
    expect(key).not.toContain(secret.slice(0, 8));
  });
});

describe("readCachedSession / writeCachedSession", () => {
  it("never stores or serves anything for a credential-free request", () => {
    writeCachedSession(null, entry(Date.now()));
    expect(getSessionCache.size).toBe(0);
    expect(readCachedSession(null)).toBeNull();
  });

  it("serves a fresh entry and drops an expired one", () => {
    const now = 1_000_000;
    writeCachedSession("k", entry(now));
    expect(readCachedSession("k", now + GET_SESSION_CACHE_TTL_MS)).not.toBe(
      null
    );
    expect(readCachedSession("k", now + GET_SESSION_CACHE_TTL_MS + 1)).toBe(
      null
    );
    expect(getSessionCache.has("k")).toBe(false);
  });

  it("returns null for an unknown key", () => {
    expect(readCachedSession("missing")).toBeNull();
  });

  it("stays within the size cap, pruning expired entries first", () => {
    const old = 0;
    const now = old + GET_SESSION_CACHE_TTL_MS + 1;
    for (let i = 0; i < GET_SESSION_CACHE_MAX_ENTRIES; i += 1) {
      writeCachedSession(`old-${i}`, entry(old));
    }
    writeCachedSession("fresh", entry(now));
    expect(getSessionCache.size).toBe(1);
    expect(getSessionCache.has("fresh")).toBe(true);
  });

  it("evicts the oldest live entry when every entry is still fresh", () => {
    const now = 5_000;
    for (let i = 0; i < GET_SESSION_CACHE_MAX_ENTRIES; i += 1) {
      writeCachedSession(`k-${i}`, entry(now));
    }
    writeCachedSession("newest", entry(now));
    expect(getSessionCache.size).toBe(GET_SESSION_CACHE_MAX_ENTRIES);
    expect(getSessionCache.has("k-0")).toBe(false);
    expect(getSessionCache.has("newest")).toBe(true);
  });

  it("overwrites an existing key without evicting anyone", () => {
    const now = 5_000;
    for (let i = 0; i < GET_SESSION_CACHE_MAX_ENTRIES; i += 1) {
      writeCachedSession(`k-${i}`, entry(now));
    }
    writeCachedSession("k-0", entry(now, "updated"));
    expect(getSessionCache.size).toBe(GET_SESSION_CACHE_MAX_ENTRIES);
    expect(getSessionCache.get("k-0")?.json).toEqual({
      user: { id: "updated" },
    });
  });
});
