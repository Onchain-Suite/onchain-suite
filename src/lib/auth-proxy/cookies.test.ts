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
  extractOnchainUser,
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
  it("parses onchain.token and onchain.user from the Cookie header", () => {
    const user = { id: "u1" };
    const header = `x=1; onchain.token=${encodeURIComponent("t o")}; onchain.user=${encodeUser(user)}`;
    expect(extractOnchainToken(header)).toBe("t o");
    expect(extractOnchainUser(header)).toEqual(user);
  });

  it("returns null for a missing or malformed onchain.user", () => {
    expect(extractOnchainUser("")).toBeNull();
    expect(extractOnchainUser("onchain.user=%%%")).toBeNull();
    expect(extractOnchainToken("other=1")).toBeNull();
  });

  it("issues HttpOnly SameSite=Lax Path=/ mirror cookies", () => {
    const res = NextResponse.json({});
    appendOnchainUserCookie(res, { id: "u1" }, "tok");
    const cookies = getSetCookieHeaders(res.headers);
    expect(cookies).toEqual([
      "onchain.token=tok; Path=/; HttpOnly; SameSite=Lax",
      `onchain.user=${encodeUser({ id: "u1" })}; Path=/; HttpOnly; SameSite=Lax`,
    ]);
  });

  it("skips the token cookie when there is no token", () => {
    const res = NextResponse.json({});
    appendOnchainUserCookie(res, null, null);
    expect(getSetCookieHeaders(res.headers)).toEqual([]);
  });

  it("clears both mirror cookies with Max-Age=0", () => {
    const res = NextResponse.json({});
    clearOnchainMirrorCookies(res);
    expect(getSetCookieHeaders(res.headers)).toEqual([
      "onchain.token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0",
      "onchain.user=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0",
    ]);
  });
});
