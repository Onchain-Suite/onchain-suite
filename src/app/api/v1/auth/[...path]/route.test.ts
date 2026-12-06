/**
 * @vitest-environment node
 */
import { NextRequest } from "next/server";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { getSessionCache } from "@/lib/auth-proxy/session-cache";

import { GET, POST } from "./route";

// The suite runs single-worker with fileParallelism disabled, so a global left
// mutated here bleeds into every file that runs after this one. Capture the
// real fetch and restore it in afterAll so a later suite's real/own-mocked
// fetch is never silently replaced by this file's mock.
const originalFetch = global.fetch;
const mockedFetch = vi.fn<typeof fetch>();
global.fetch = mockedFetch as unknown as typeof fetch;

beforeEach(() => {
  mockedFetch.mockReset();
  getSessionCache.clear();
});

afterAll(() => {
  global.fetch = originalFetch;
});

interface CreateUpstreamResponseParams {
  status: number;
  headers?: Record<string, string>;
  body?: string;
}

const createUpstreamResponse = (opts: CreateUpstreamResponseParams) => {
  const headers = new Headers(opts.headers ?? {});
  const body = typeof opts.body === "string" ? opts.body : "";
  return {
    status: opts.status,
    ok: opts.status >= 200 && opts.status < 300,
    headers,
    arrayBuffer: async () => new TextEncoder().encode(body).buffer,
    json: async () => JSON.parse(body),
  } as unknown as Response;
};

describe("Auth Proxy API", () => {
  it("rewrites Origin to backend origin when proxying auth requests", async () => {
    mockedFetch.mockResolvedValueOnce(
      createUpstreamResponse({
        status: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ok: true }),
      })
    );

    const req = new NextRequest(
      "https://www.onchainsuite.com/api/v1/auth/sign-in/email",
      {
        method: "POST",
        body: JSON.stringify({ email: "a@b.com", password: "x" }),
        headers: {
          "content-type": "application/json",
          origin: "https://www.onchainsuite.com",
          referer: "https://www.onchainsuite.com/auth/signin",
        },
      }
    );

    const res = await POST(req, {
      params: Promise.resolve({ path: ["sign-in", "email"] }),
    });

    expect(res.status).toBe(200);
    const [, init] = mockedFetch.mock.calls[0] ?? [];
    const headers = (init?.headers as Headers) ?? new Headers();
    expect(headers.get("origin")).toBe("http://127.0.0.1:3333");
  });

  it("rewrites Secure/Domain cookies for localhost http callback", async () => {
    mockedFetch.mockResolvedValueOnce(
      createUpstreamResponse({
        status: 302,
        headers: {
          location: "https://example.com/after",
          "set-cookie":
            "__Secure-better-auth.session_token=abc; Domain=api.onchainsuite.com; Path=/; HttpOnly; Secure; SameSite=None",
        },
      })
    );

    const req = new NextRequest(
      "http://localhost:3000/api/v1/auth/callback/google?code=abc"
    );
    const res = await GET(req, {
      params: Promise.resolve({ path: ["callback", "google"] }),
    });

    expect(res.status).toBe(302);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("better-auth.session_token=abc");
    expect(setCookie).not.toMatch(/;\s*Domain=/i);
    expect(setCookie).not.toMatch(/;\s*Secure/i);
    expect(setCookie).toMatch(/;\s*SameSite=Lax/i);
    expect(res.headers.get("location")).toBe("https://example.com/after");
  });

  it("adds Domain=.onchainsuite.com for better-auth cookies on production hostnames", async () => {
    mockedFetch.mockResolvedValueOnce(
      createUpstreamResponse({
        status: 200,
        headers: {
          "content-type": "application/json",
          "set-cookie":
            "__Secure-better-auth.state=abc; Max-Age=300; Path=/; HttpOnly; Secure; SameSite=Lax",
        },
        body: JSON.stringify({ ok: true }),
      })
    );

    const req = new NextRequest(
      "https://www.onchainsuite.com/api/v1/auth/sign-in/social",
      {
        method: "POST",
        body: JSON.stringify({ provider: "google", callbackURL: "/dashboard" }),
        headers: { "content-type": "application/json" },
      }
    );

    const res = await POST(req, {
      params: Promise.resolve({ path: ["sign-in", "social"] }),
    });

    expect(res.status).toBe(200);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("__Secure-better-auth.state=abc");
    expect(setCookie).toMatch(/;\s*Domain=\.onchainsuite\.com/i);
  });

  it("returns 502 when upstream is unreachable", async () => {
    mockedFetch.mockRejectedValueOnce(new Error("network down"));

    const req = new NextRequest(
      "http://localhost:3000/api/v1/auth/sign-in/social",
      {
        method: "POST",
        body: JSON.stringify({ provider: "google", callbackURL: "/dashboard" }),
        headers: { "content-type": "application/json" },
      }
    );
    const res = await POST(req, {
      params: Promise.resolve({ path: ["sign-in", "social"] }),
    });
    const json = await res.json();

    expect(res.status).toBe(502);
    expect(json).toEqual(
      expect.objectContaining({
        error: "upstream_unreachable",
      })
    );
  });

  it("passes through 403 responses (blocked accounts) from upstream", async () => {
    mockedFetch.mockResolvedValueOnce(
      createUpstreamResponse({
        status: 403,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ error: "account_blocked" }),
      })
    );

    const req = new NextRequest(
      "http://localhost:3000/api/v1/auth/social/google",
      {
        method: "POST",
        body: JSON.stringify({ idToken: "fake" }),
        headers: { "content-type": "application/json" },
      }
    );
    const res = await POST(req, {
      params: Promise.resolve({ path: ["social", "google"] }),
    });
    const text = await res.text();

    expect(res.status).toBe(403);
    expect(text).toContain("account_blocked");
  });

  it("prefers live upstream session data over stale onchain.user cookie data", async () => {
    const staleUser = Buffer.from(
      JSON.stringify({
        id: "stale-user",
        email: "stale@example.com",
        name: "Stale User",
      }),
      "utf8"
    ).toString("base64");

    mockedFetch.mockResolvedValueOnce(
      createUpstreamResponse({
        status: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          user: {
            id: "live-user",
            email: "live@example.com",
            name: "Live User",
          },
        }),
      })
    );

    const req = new NextRequest(
      "http://localhost:3000/api/v1/auth/get-session",
      {
        headers: {
          cookie: `onchain.token=stale-token; onchain.user=${encodeURIComponent(staleUser)}; better-auth.session_token=live-session-token`,
        },
      }
    );

    const res = await GET(req, {
      params: Promise.resolve({ path: ["get-session"] }),
    });
    const json = await res.json();
    const setCookie = res.headers.get("set-cookie") ?? "";

    expect(res.status).toBe(200);
    expect(json).toEqual(
      expect.objectContaining({
        user: expect.objectContaining({
          email: "live@example.com",
          name: "Live User",
        }),
      })
    );
    expect(setCookie).toContain("onchain.user=");
    expect(setCookie).not.toContain("onchain.token=live-session-token");

    const [, init] = mockedFetch.mock.calls[0] ?? [];
    const headers = (init?.headers as Headers) ?? new Headers();
    expect(headers.get("authorization")).toBeNull();
  });

  it("never serves the onchain.user cookie as a session when no backend vouches for it", async () => {
    // The cookie is unsigned JSON from the browser. This used to be returned
    // as a 200 session, which let anyone get past the auth guard as anyone.
    const forgedUser = {
      id: "cookie-user",
      email: "cookie@example.com",
      name: "Cookie User",
    };
    const encodedUser = Buffer.from(
      JSON.stringify(forgedUser),
      "utf8"
    ).toString("base64");

    mockedFetch.mockResolvedValueOnce(
      createUpstreamResponse({
        status: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ session: {} }),
      })
    );
    mockedFetch.mockResolvedValueOnce(
      createUpstreamResponse({
        status: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ session: {} }),
      })
    );

    const req = new NextRequest(
      "http://localhost:3000/api/v1/auth/get-session",
      {
        headers: {
          cookie: `onchain.token=cookie-token; onchain.user=${encodeURIComponent(encodedUser)}`,
        },
      }
    );

    const res = await GET(req, {
      params: Promise.resolve({ path: ["get-session"] }),
    });
    const json = await res.json();

    expect(json?.user).toBeUndefined();
    expect(JSON.stringify(json)).not.toContain("cookie@example.com");
    expect(res.headers.get("x-session-miss")).toBe("no-session-cookie-sent");
    expect(mockedFetch).toHaveBeenCalledTimes(2);
  });

  it("forwards the session cookie from the verify-email 302 without following the redirect", async () => {
    // The backend answers verify-email with a 302 that CARRIES the session
    // cookie. If the proxy let fetch follow the redirect, that Set-Cookie would
    // be dropped and onboarding would report "No active session found". So we
    // fetch with redirect:"manual" and forward the cookie ourselves.
    mockedFetch.mockResolvedValueOnce(
      createUpstreamResponse({
        status: 302,
        headers: {
          location: "https://www.onchainsuite.com/dashboard?verified=true",
          "set-cookie":
            "__Secure-better-auth.session_token=TOK.SIG; Domain=onchainsuite.com; Path=/; HttpOnly; Secure; SameSite=Lax",
        },
      })
    );

    const req = new NextRequest(
      "https://www.onchainsuite.com/api/v1/auth/verify-email?token=abc"
    );
    const res = await GET(req, {
      params: Promise.resolve({ path: ["verify-email"] }),
    });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toEqual({ success: true });

    // The cookie the browser needs actually lands, rewritten cross-subdomain.
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("__Secure-better-auth.session_token=TOK.SIG");
    expect(setCookie).toMatch(/;\s*Domain=\.onchainsuite\.com/i);

    // And we did NOT let fetch follow the 302.
    const [, init] = mockedFetch.mock.calls[0] ?? [];
    expect((init as { redirect?: string })?.redirect).toBe("manual");
  });

  it("reports a failed verification when the 302 does not land on verified=true", async () => {
    mockedFetch.mockResolvedValueOnce(
      createUpstreamResponse({
        status: 302,
        headers: {
          location:
            "https://www.onchainsuite.com/verify-email?error=token_expired",
        },
      })
    );

    const req = new NextRequest(
      "https://www.onchainsuite.com/api/v1/auth/verify-email?token=stale"
    );
    const res = await GET(req, {
      params: Promise.resolve({ path: ["verify-email"] }),
    });
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json).toEqual(expect.objectContaining({ success: false }));
  });

  it.each([
    [
      "https://www.onchainsuite.com/auth/verify-email?status=expired",
      410,
      /expired/i,
    ],
    [
      "https://www.onchainsuite.com/auth/sign-in?verified=already",
      409,
      /already verified/i,
    ],
  ])(
    "names the verify-email failure from the backend redirect %s",
    async (location, status, message) => {
      mockedFetch.mockResolvedValueOnce(
        createUpstreamResponse({ status: 302, headers: { location } })
      );

      const req = new NextRequest(
        "https://www.onchainsuite.com/api/v1/auth/verify-email?token=used"
      );
      const res = await GET(req, {
        params: Promise.resolve({ path: ["verify-email"] }),
      });
      const json = await res.json();

      expect(res.status).toBe(status);
      expect(json.success).toBe(false);
      expect(json.message).toMatch(message);
    }
  );

  it("clears mirrored onchain cookies on sign-out", async () => {
    mockedFetch.mockResolvedValueOnce(
      createUpstreamResponse({
        status: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ success: true }),
      })
    );

    const req = new NextRequest("http://localhost:3000/api/v1/auth/sign-out", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: "onchain.token=abc; onchain.user=def",
      },
    });

    const res = await POST(req, {
      params: Promise.resolve({ path: ["sign-out"] }),
    });
    const setCookie = res.headers.get("set-cookie") ?? "";

    expect(res.status).toBe(200);
    expect(setCookie).toContain("onchain.token=;");
    expect(setCookie).toContain("onchain.user=;");
  });
});

describe("verify-email routing", () => {
  // A dedicated src/app/api/v1/auth/verify-email/route.ts takes precedence over
  // this catch-all in Next's router. One existed until 2026-12-03: it verified
  // the token through POST /auth/verify-token, which creates no session, so
  // every email sign-up reached onboarding signed out and the verify-email
  // branch above (the one that forwards the session cookie) never ran.
  it("is served by the catch-all, not a shadowing route", async () => {
    const { existsSync } = await import("node:fs");
    const { join } = await import("node:path");
    const shadow = join(
      process.cwd(),
      "src/app/api/v1/auth/verify-email/route.ts"
    );
    expect(existsSync(shadow)).toBe(false);
  });
});
