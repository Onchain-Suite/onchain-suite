/**
 * @vitest-environment node
 */
import { NextResponse } from "next/server";
import { describe, expect, it } from "vitest";

import { AUTH_COOKIE_PREFIX, SESSION_COOKIE_NAME } from "@/lib/auth-cookie";

import {
  appendOnchainUserCookie,
  clearOnchainMirrorCookies,
  extractOnchainToken,
  getSetCookieHeaders,
  rewriteSetCookieForLocalDev,
} from "./cookies";

const encodeUser = (user: unknown) =>
  encodeURIComponent(
    Buffer.from(JSON.stringify(user), "utf8").toString("base64")
  );

describe("rewriteSetCookieForLocalDev", () => {
  const session = `${SESSION_COOKIE_NAME}=abc; Domain=.onchainsuite.com; Path=/api; Secure; HttpOnly; SameSite=None`;

  it("on http localhost drops Domain and Secure, forces Path=/, downgrades SameSite=None", () => {
    const out = rewriteSetCookieForLocalDev(
      session,
      new URL("http://localhost:3000/x")
    );
    expect(out).not.toMatch(/Domain=/i);
    expect(out).not.toMatch(/Secure/i);
    expect(out).toMatch(/; Path=\/(;|$)/);
    expect(out).not.toMatch(/Path=\/api/);
    expect(out).toMatch(/SameSite=Lax/);
    expect(out).toMatch(/HttpOnly/);
  });

  it("on https localhost keeps Secure and SameSite=None", () => {
    const out = rewriteSetCookieForLocalDev(
      session,
      new URL("https://127.0.0.1/x")
    );
    expect(out).not.toMatch(/Domain=/i);
    expect(out).toMatch(/Secure/);
    expect(out).toMatch(/SameSite=None/);
  });

  it("appends Path=/ on localhost when the cookie had no Path", () => {
    const out = rewriteSetCookieForLocalDev(
      "a=b; HttpOnly",
      new URL("http://localhost/")
    );
    expect(out).toBe("a=b; HttpOnly; Path=/");
  });

  it("on onchainsuite.com hosts rescopes auth cookies to .onchainsuite.com", () => {
    const out = rewriteSetCookieForLocalDev(
      `${AUTH_COOKIE_PREFIX}.session_token=abc; Domain=api.onchainsuite.com; Path=/; Secure; HttpOnly; SameSite=None`,
      new URL("https://app.onchainsuite.com/x")
    );
    expect(out).toMatch(/; Domain=\.onchainsuite\.com$/);
    expect(out).not.toMatch(/Domain=api\./);
    expect(out).toMatch(/Secure/);
    expect(out).toMatch(/SameSite=None/);
  });

  it("never adds a Domain to __Host- prefixed or non-auth cookies", () => {
    const host = `__Host-${AUTH_COOKIE_PREFIX}.session_token=abc; Path=/; Secure`;
    const other = "theme=dark; Path=/";
    const url = new URL("https://onchainsuite.com/");
    expect(rewriteSetCookieForLocalDev(host, url)).toBe(host);
    expect(rewriteSetCookieForLocalDev(other, url)).toBe(other);
  });

  it("leaves cookies untouched on any other host", () => {
    expect(
      rewriteSetCookieForLocalDev(session, new URL("https://evil.example/x"))
    ).toBe(session);
    expect(
      rewriteSetCookieForLocalDev(
        session,
        new URL("https://onchainsuite.com.evil.example/x")
      )
    ).toBe(session);
  });
});

describe("onchain mirror cookies", () => {
  const HTTPS = new URL("https://app.onchainsuite.com/api/v1/auth/x");
  const HTTP_LOCAL = new URL("http://localhost:3000/api/v1/auth/x");

  /** The attribute list of one Set-Cookie, name=value excluded. */
  const attributesOf = (cookie: string) => cookie.split("; ").slice(1);

  it("parses onchain.token from the Cookie header", () => {
    const header = `x=1; onchain.token=${encodeURIComponent("t o")}`;
    expect(extractOnchainToken(header)).toBe("t o");
  });

  it("reads no token from a missing, empty or unrelated cookie", () => {
    expect(extractOnchainToken("")).toBeNull();
    expect(extractOnchainToken("other=1")).toBeNull();
    expect(extractOnchainToken("onchain.token=")).toBeNull();
    expect(extractOnchainToken("onchain.tokenx=abc")).toBeNull();
  });

  it("issues Secure HttpOnly SameSite=Lax Path=/ mirror cookies over https", () => {
    const res = NextResponse.json({});
    appendOnchainUserCookie(res, HTTPS, { id: "u1" }, "tok");
    expect(getSetCookieHeaders(res.headers)).toEqual([
      "onchain.token=tok; Path=/; HttpOnly; SameSite=Lax; Secure",
      `onchain.user=${encodeUser({ id: "u1" })}; Path=/; HttpOnly; SameSite=Lax; Secure`,
    ]);
  });

  it("omits Secure on plain-http localhost, which could not store it", () => {
    const res = NextResponse.json({});
    appendOnchainUserCookie(res, HTTP_LOCAL, { id: "u1" }, "tok");
    for (const cookie of getSetCookieHeaders(res.headers)) {
      expect(attributesOf(cookie)).toEqual([
        "Path=/",
        "HttpOnly",
        "SameSite=Lax",
      ]);
    }
  });

  it("skips each cookie when its value is missing or empty", () => {
    const none = NextResponse.json({});
    appendOnchainUserCookie(none, HTTPS, null, null);
    expect(getSetCookieHeaders(none.headers)).toEqual([]);

    const emptyToken = NextResponse.json({});
    appendOnchainUserCookie(emptyToken, HTTPS, null, "");
    expect(getSetCookieHeaders(emptyToken.headers)).toEqual([]);
  });

  it("cannot be steered by a hostile token or user into extra attributes", () => {
    const res = NextResponse.json({});
    appendOnchainUserCookie(
      res,
      HTTPS,
      { id: "u1", name: "x; Domain=evil.example; Max-Age=999999" },
      "tok; Domain=evil.example; SameSite=None"
    );
    const cookies = getSetCookieHeaders(res.headers);
    expect(cookies).toHaveLength(2);
    for (const cookie of cookies) {
      expect(attributesOf(cookie)).toEqual([
        "Path=/",
        "HttpOnly",
        "SameSite=Lax",
        "Secure",
      ]);
      expect(cookie).not.toMatch(/Domain=|SameSite=None|Max-Age/i);
    }
  });

  it("clears both mirror cookies with Max-Age=0, Secure over https", () => {
    const res = NextResponse.json({});
    clearOnchainMirrorCookies(res, HTTPS);
    expect(getSetCookieHeaders(res.headers)).toEqual([
      "onchain.token=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0",
      "onchain.user=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0",
    ]);
  });
});
