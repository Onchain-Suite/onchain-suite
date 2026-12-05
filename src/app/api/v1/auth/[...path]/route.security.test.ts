/**
 * @vitest-environment node
 *
 * Adversarial tests for the auth proxy: what a hostile browser or a hostile
 * upstream payload must NOT be able to do. Happy paths live in route.test.ts.
 */
import { NextRequest } from "next/server";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { SESSION_COOKIE_NAME } from "@/lib/auth-cookie";
import { getSessionCache } from "@/lib/auth-proxy/session-cache";

import { GET, POST } from "./route";

const BACKEND = "https://backend.test/api/v1";
const originalFetch = global.fetch;
const mockedFetch = vi.fn<typeof fetch>();
global.fetch = mockedFetch as unknown as typeof fetch;

beforeEach(() => {
  mockedFetch.mockReset();
  getSessionCache.clear();
  vi.stubEnv("BACKEND_URL", BACKEND);
  vi.stubEnv("BACKEND_API_KEY", "server-key");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

afterAll(() => {
  global.fetch = originalFetch;
});

interface UpstreamParams {
  status: number;
  headers?: Record<string, string>;
  json?: unknown;
}

const upstream = ({ status, headers, json }: UpstreamParams) => {
  const body = json === undefined ? "" : JSON.stringify(json);
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: new Headers({
      ...(json === undefined ? {} : { "content-type": "application/json" }),
      ...headers,
    }),
    arrayBuffer: async () => new TextEncoder().encode(body).buffer,
    json: async () => JSON.parse(body),
  } as unknown as Response;
};

const user = (id: string) => ({ user: { id, email: `${id}@example.com` } });
const encodeUser = (value: unknown) =>
  encodeURIComponent(Buffer.from(JSON.stringify(value)).toString("base64"));

const getSession = (cookie: string, origin = "http://localhost:3000") =>
  GET(
    new NextRequest(`${origin}/api/v1/auth/get-session`, {
      headers: cookie ? { cookie } : {},
    }),
    { params: Promise.resolve({ path: ["get-session"] }) }
  );

interface PostParams {
  path: string[];
  body?: unknown;
  origin?: string;
  headers?: Record<string, string>;
}

const post = ({
  path,
  body = {},
  origin = "http://localhost:3000",
  headers,
}: PostParams) =>
  POST(
    new NextRequest(`${origin}/api/v1/auth/${path.join("/")}`, {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", ...headers },
    }),
    { params: Promise.resolve({ path }) }
  );

const calledUrls = () => mockedFetch.mock.calls.map(([url]) => String(url));
const initOf = (call: number) =>
  (mockedFetch.mock.calls[call]?.[1] ?? {}) as RequestInit;

const LONG_TOKEN = "t".repeat(40);

describe("session cache isolation", () => {
  it("never hands a cached session to a request without credentials", async () => {
    // Alice's browser sends a cookie the proxy does not recognise as a
    // credential, but the backend still resolves her. The old key for that
    // request was `c:<cookie header length>`.
    const aliceCookie = "backend_sid=alice-secret-sid";
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 200, json: user("alice") })
    );
    expect((await (await getSession(aliceCookie)).json()).user.id).toBe(
      "alice"
    );

    // A stranger whose cookie header happens to be just as long. Before the
    // fix this was served Alice's session from cache, with no backend call.
    const stranger = `x=${"y".repeat(aliceCookie.length - 2)}`;
    expect(stranger.length).toBe(aliceCookie.length);
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 200, json: { session: null } })
    );
    mockedFetch.mockResolvedValueOnce(upstream({ status: 401, json: {} }));
    const res = await getSession(stranger);
    expect(JSON.stringify(await res.json())).not.toContain("alice");
    expect(mockedFetch.mock.calls.length).toBeGreaterThan(1);
  });

  it("does not cache credential-free requests at all", async () => {
    for (let i = 0; i < 2; i += 1) {
      mockedFetch.mockResolvedValueOnce(
        upstream({ status: 200, json: user("ghost") })
      );
      await getSession("theme=dark");
    }
    expect(mockedFetch).toHaveBeenCalledTimes(2);
    expect(getSessionCache.size).toBe(0);
  });

  it("does not let two tokens with the same 32-char prefix share an entry", async () => {
    const prefix = "p".repeat(32);
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 200, json: user("alice") })
    );
    await getSession(`onchain.token=${prefix}-alice`);

    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 200, json: user("bob") })
    );
    const res = await getSession(`onchain.token=${prefix}-bob`);
    expect((await res.json()).user.id).toBe("bob");
    expect(mockedFetch).toHaveBeenCalledTimes(2);
  });

  it("serves the same credentials from cache within the TTL", async () => {
    const cookie = `${SESSION_COOKIE_NAME}=sess-1`;
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 200, json: user("alice") })
    );
    await getSession(cookie);
    const res = await getSession(cookie);
    expect((await res.json()).user.id).toBe("alice");
    expect(mockedFetch).toHaveBeenCalledTimes(1);
  });

  it("does not cache a response without a user", async () => {
    const cookie = `${SESSION_COOKIE_NAME}=sess-2`;
    mockedFetch.mockResolvedValue(
      upstream({ status: 200, json: { session: null } })
    );
    await getSession(cookie);
    await getSession(cookie);
    expect(getSessionCache.size).toBe(0);
  });

  it("forgets every cached session on sign-out", async () => {
    const cookie = `${SESSION_COOKIE_NAME}=sess-3`;
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 200, json: user("alice") })
    );
    await getSession(cookie);
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 200, json: { success: true } })
    );
    await post({ path: ["sign-out"] });
    mockedFetch.mockResolvedValueOnce(upstream({ status: 401, json: {} }));
    mockedFetch.mockResolvedValueOnce(upstream({ status: 401, json: {} }));
    mockedFetch.mockResolvedValueOnce(upstream({ status: 401, json: {} }));
    const res = await getSession(cookie);
    expect(JSON.stringify(await res.json())).not.toContain("alice");
  });
});

describe("forged onchain.user cookie", () => {
  const forged = `onchain.user=${encodeUser({ id: "admin", email: "ceo@example.com" })}`;

  it("is not a session when the backend rejects the request and the profile check fails", async () => {
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 401, json: { error: "unauthorized" } })
    );
    mockedFetch.mockResolvedValueOnce(upstream({ status: 401, json: {} }));
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 401, json: { error: "unauthorized" } })
    );
    const res = await getSession(`onchain.token=${LONG_TOKEN}; ${forged}`);
    expect(res.status).toBe(401);
    expect(JSON.stringify(await res.json())).not.toContain("ceo@example.com");
  });

  it("is not a session on its own, with no token at all", async () => {
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 200, json: { session: null } })
    );
    mockedFetch.mockResolvedValueOnce(upstream({ status: 401, json: {} }));
    const res = await getSession(forged);
    expect(JSON.stringify(await res.json())).not.toContain("ceo@example.com");
  });

  it("is not a session when the backend is unreachable", async () => {
    mockedFetch.mockRejectedValueOnce(new TypeError("fetch failed"));
    const res = await getSession(`onchain.token=${LONG_TOKEN}; ${forged}`);
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain("ceo@example.com");
  });

  it("is not a session when the backend 500s and the profile request throws", async () => {
    mockedFetch.mockResolvedValueOnce(upstream({ status: 500, json: {} }));
    mockedFetch.mockRejectedValueOnce(new TypeError("fetch failed"));
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 500, json: { error: "boom" } })
    );
    const res = await getSession(`onchain.token=${LONG_TOKEN}; ${forged}`);
    expect(JSON.stringify(await res.json())).not.toContain("ceo@example.com");
  });

  it("loses to the real user the profile check returns", async () => {
    mockedFetch.mockResolvedValueOnce(upstream({ status: 401, json: {} }));
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 200, json: user("real") })
    );
    const res = await getSession(`onchain.token=${LONG_TOKEN}; ${forged}`);
    const json = await res.json();
    expect(json.user.id).toBe("real");
    expect(JSON.stringify(json)).not.toContain("ceo@example.com");
  });
});

describe("post-sign-in redirect (SSRF)", () => {
  const signInWithRedirect = (redirect: string) => {
    mockedFetch.mockResolvedValueOnce(
      upstream({
        status: 200,
        json: { token: LONG_TOKEN, redirect, ...user("alice") },
      })
    );
    mockedFetch.mockResolvedValue(
      upstream({ status: 302, headers: { "set-cookie": "a=b" } })
    );
    return post({
      path: ["sign-in", "email"],
      body: { email: "a@b.co", password: "x" },
    });
  };

  it.each([
    ["cloud metadata", "http://169.254.169.254/latest/meta-data/iam"],
    ["an internal host", "http://10.0.0.5:8080/admin"],
    ["localhost", "http://127.0.0.1:6379/"],
    ["a look-alike host", "https://backend.test.evil.example/x"],
    ["userinfo pointing elsewhere", "https://backend.test@evil.example/x"],
    ["a different port on the backend host", "https://backend.test:8443/x"],
    ["a scheme downgrade", "http://backend.test/x"],
    ["a file URL", "file:///etc/passwd"],
  ])("does not fetch %s", async (_label, redirect) => {
    const res = await signInWithRedirect(redirect);
    expect(res.status).toBe(200);
    expect(mockedFetch).toHaveBeenCalledTimes(1);
    // The sign-in itself still completes: mirror cookies are set.
    expect(res.headers.get("set-cookie") ?? "").toContain("onchain.token=");
  });

  it("follows a redirect on the backend's own origin, relative or absolute", async () => {
    await signInWithRedirect("/auth/callback?state=1");
    expect(calledUrls()[1]).toBe("https://backend.test/auth/callback?state=1");
    expect(initOf(1).redirect).toBe("manual");

    mockedFetch.mockReset();
    await signInWithRedirect("https://backend.test/api/v1/auth/done");
    expect(calledUrls()[1]).toBe("https://backend.test/api/v1/auth/done");
  });

  it("still completes the sign-in when the allowed redirect fetch fails", async () => {
    const errorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    mockedFetch.mockResolvedValueOnce(
      upstream({
        status: 200,
        json: { token: LONG_TOKEN, redirect: "/auth/cb" },
      })
    );
    mockedFetch.mockRejectedValueOnce(
      new DOMException("timed out", "TimeoutError")
    );
    const res = await post({ path: ["sign-in", "email"] });
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie") ?? "").toContain("onchain.token=");
    errorSpy.mockRestore();
  });
});

describe("every upstream call is bounded", () => {
  it("passes an abort signal to the generic, session, profile, verify and redirect fetches", async () => {
    mockedFetch.mockResolvedValueOnce(upstream({ status: 401, json: {} }));
    mockedFetch.mockResolvedValueOnce(upstream({ status: 401, json: {} }));
    mockedFetch.mockResolvedValueOnce(upstream({ status: 401, json: {} }));
    await getSession(`onchain.token=${LONG_TOKEN}`);

    mockedFetch.mockResolvedValueOnce(
      upstream({
        status: 200,
        json: { token: LONG_TOKEN, redirect: "/auth/cb" },
      })
    );
    mockedFetch.mockResolvedValueOnce(upstream({ status: 302 }));
    await post({ path: ["sign-in", "email"] });

    mockedFetch.mockResolvedValueOnce(
      upstream({
        status: 302,
        headers: { location: "https://app.test/?verified=true" },
      })
    );
    await GET(
      new NextRequest("http://localhost:3000/api/v1/auth/verify-email?token=t"),
      {
        params: Promise.resolve({ path: ["verify-email"] }),
      }
    );

    expect(mockedFetch.mock.calls.length).toBe(6);
    mockedFetch.mock.calls.forEach(([url, init]) => {
      expect(
        (init as RequestInit | undefined)?.signal,
        String(url)
      ).toBeInstanceOf(AbortSignal);
    });
  });

  it("answers 502 when the generic call times out", async () => {
    mockedFetch.mockRejectedValueOnce(
      new DOMException("timed out", "TimeoutError")
    );
    const res = await post({ path: ["sign-up", "email"] });
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual(
      expect.objectContaining({ error: "upstream_unreachable" })
    );
  });

  it("answers 502 when verify-email times out", async () => {
    mockedFetch.mockRejectedValueOnce(
      new DOMException("timed out", "TimeoutError")
    );
    const res = await GET(
      new NextRequest("http://localhost:3000/api/v1/auth/verify-email?token=t"),
      { params: Promise.resolve({ path: ["verify-email"] }) }
    );
    expect(res.status).toBe(502);
    expect((await res.json()).success).toBe(false);
  });

  it("answers 502 with a session-miss reason when get-session times out", async () => {
    mockedFetch.mockRejectedValueOnce(
      new DOMException("timed out", "TimeoutError")
    );
    const res = await getSession(`onchain.token=${LONG_TOKEN}`);
    expect(res.status).toBe(502);
    expect(res.headers.get("x-session-miss")).toBe("upstream-unreachable");
  });
});

describe("client-supplied credentials", () => {
  it("replaces a client x-api-key with the server key", async () => {
    mockedFetch.mockResolvedValueOnce(upstream({ status: 200, json: {} }));
    await post({
      path: ["sign-in", "email"],
      headers: { "x-api-key": "attacker-key" },
    });
    const headers = initOf(0).headers as Headers;
    expect(headers.get("x-api-key")).toBe("server-key");
  });

  it("strips a client x-api-key when the server has none", async () => {
    vi.stubEnv("BACKEND_API_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_API_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_API_KEY", "");
    mockedFetch.mockResolvedValueOnce(upstream({ status: 200, json: {} }));
    await post({
      path: ["sign-in", "email"],
      headers: { "x-api-key": "attacker-key" },
    });
    expect((initOf(0).headers as Headers).has("x-api-key")).toBe(false);
  });
});

describe("mirror cookie flags", () => {
  it("sets Secure on the mirror cookies over https", async () => {
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 200, json: { token: LONG_TOKEN, ...user("alice") } })
    );
    const res = await post({
      path: ["sign-in", "email"],
      origin: "https://app.onchainsuite.com",
    });
    const cookies = res.headers
      .getSetCookie()
      .filter((c) => c.startsWith("onchain."));
    expect(cookies).toHaveLength(2);
    for (const cookie of cookies) expect(cookie).toMatch(/;\s*Secure/);
  });

  it("clears them with Secure over https on sign-out", async () => {
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 200, json: { success: true } })
    );
    const res = await post({
      path: ["sign-out"],
      origin: "https://app.onchainsuite.com",
    });
    const cleared = res.headers
      .getSetCookie()
      .filter((c) => c.startsWith("onchain."));
    expect(cleared).toHaveLength(2);
    for (const cookie of cleared) {
      expect(cookie).toMatch(/Max-Age=0/);
      expect(cookie).toMatch(/;\s*Secure/);
    }
  });

  it("does not mirror a short or missing token", async () => {
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 200, json: { token: "short" } })
    );
    const res = await post({ path: ["sign-in", "email"] });
    expect(res.headers.get("set-cookie") ?? "").not.toContain("onchain.token=");
  });

  it("ignores a sign-in response that is not JSON", async () => {
    mockedFetch.mockResolvedValueOnce(
      upstream({ status: 200, headers: { "content-type": "text/html" } })
    );
    const res = await post({ path: ["sign-in", "email"] });
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie") ?? "").not.toContain("onchain.");
  });
});
