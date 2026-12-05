import { describe, expect, it } from "vitest";

import {
  classifyVerifyEmailRedirect,
  extractSessionTokenFromResponse,
  getRedirectUrlFromResponse,
  normalizeUserFromResponse,
  toAbsoluteUrl,
} from "./payload";

const LONG = "x".repeat(21);

describe("normalizeUserFromResponse", () => {
  it("reads user from the shapes the backend returns", () => {
    expect(normalizeUserFromResponse({ user: { id: 1 } })).toEqual({ id: 1 });
    expect(normalizeUserFromResponse({ data: { user: { id: 2 } } })).toEqual({
      id: 2,
    });
    expect(
      normalizeUserFromResponse({ data: { data: { user: { id: 3 } } } })
    ).toEqual({ id: 3 });
    expect(normalizeUserFromResponse(null)).toBeNull();
    expect(normalizeUserFromResponse({ user: null })).toBeNull();
  });
});

describe("extractSessionTokenFromResponse", () => {
  it("only accepts string tokens longer than 20 characters", () => {
    expect(extractSessionTokenFromResponse({ token: "short" })).toBeNull();
    expect(extractSessionTokenFromResponse({ token: 12345 })).toBeNull();
    expect(extractSessionTokenFromResponse({ token: LONG })).toBe(LONG);
    expect(
      extractSessionTokenFromResponse({ data: { session: { token: LONG } } })
    ).toBe(LONG);
  });
});

describe("getRedirectUrlFromResponse", () => {
  it("prefers direct url fields and digs into redirect objects", () => {
    expect(getRedirectUrlFromResponse({ url: "/a" })).toBe("/a");
    expect(
      getRedirectUrlFromResponse({ redirect: { nested: { href: "/b" } } })
    ).toBe("/b");
    expect(getRedirectUrlFromResponse({ redirect: { x: "nope" } })).toBeNull();
    expect(getRedirectUrlFromResponse("x")).toBeNull();
  });
});

describe("toAbsoluteUrl", () => {
  it("resolves relative paths against the base origin, passes absolute ones through", () => {
    expect(toAbsoluteUrl("/cb?x=1", "https://api.test/api/v1/auth/a")).toBe(
      "https://api.test/cb?x=1"
    );
    // Pinned as current behaviour: absolute URLs from the payload are not
    // restricted to the backend origin.
    expect(toAbsoluteUrl("https://other.test/p", "https://api.test/")).toBe(
      "https://other.test/p"
    );
  });
});

describe("classifyVerifyEmailRedirect", () => {
  it("succeeds only on a 3xx to verified=true", () => {
    expect(
      classifyVerifyEmailRedirect(302, "/dashboard?verified=true")
    ).toEqual({ succeeded: true, status: 200 });
    expect(
      classifyVerifyEmailRedirect(200, "/dashboard?verified=true").succeeded
    ).toBe(false);
    expect(
      classifyVerifyEmailRedirect(302, "/dashboard?verified=trueish").succeeded
    ).toBe(false);
  });

  it("maps named failures to 409 / 410 / 400", () => {
    expect(classifyVerifyEmailRedirect(302, "/x?verified=already").status).toBe(
      409
    );
    expect(classifyVerifyEmailRedirect(302, "/x?status=expired").status).toBe(
      410
    );
    expect(classifyVerifyEmailRedirect(302, "/x?verified=false")).toEqual({
      succeeded: false,
      status: 400,
      message: "Verification failed",
    });
  });
});
