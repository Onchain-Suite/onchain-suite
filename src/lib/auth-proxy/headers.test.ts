/**
 * @vitest-environment node
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SESSION_COOKIE_NAME } from "@/lib/auth-cookie";

import {
  buildTargetUrl,
  buildUpstreamRequestHeaders,
  isBackendOrigin,
  stripUpstreamResponseHeaders,
  withAuthHeaders,
} from "./headers";

const BACKEND = "https://backend.test/api/v1";

beforeEach(() => {
  vi.stubEnv("BACKEND_URL", BACKEND);
  vi.stubEnv("BACKEND_API_KEY", "test-key");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("buildTargetUrl", () => {
  it("routes organization/* to the organization plugin and the rest to auth/*", () => {
    expect(buildTargetUrl(BACKEND, ["organization", "list"], "?a=1")).toBe(
      `${BACKEND}/organization/list?a=1`
    );
    expect(buildTargetUrl(BACKEND, ["sign-in", "email"], "")).toBe(
      `${BACKEND}/auth/sign-in/email`
    );
  });
});

describe("buildUpstreamRequestHeaders", () => {
  const incoming = () =>
    new Headers({
      host: "app.onchainsuite.com",
      connection: "keep-alive",
      "content-length": "10",
      "accept-encoding": "gzip",
      origin: "https://attacker.example",
      referer: "https://attacker.example/page",
      "content-type": "application/json",
    });

  it("strips hop-by-hop headers and keeps the rest", () => {
    const out = buildUpstreamRequestHeaders(
      incoming(),
      new URL("https://app.onchainsuite.com/api/v1/auth/x")
    );
    for (const h of ["host", "connection", "content-length", "accept-encoding"])
      expect(out.has(h)).toBe(false);
    expect(out.get("content-type")).toBe("application/json");
  });

  it("presents the backend origin for onchainsuite.com hosts", () => {
    const out = buildUpstreamRequestHeaders(
      incoming(),
      new URL("https://app.onchainsuite.com/api/v1/auth/x")
    );
    expect(out.get("origin")).toBe("https://backend.test");
    expect(out.get("referer")).toBe("https://backend.test/");
  });

  it("uses the request origin on localhost and other hosts, never the client-sent Origin", () => {
    const local = buildUpstreamRequestHeaders(
      incoming(),
      new URL("http://localhost:3000/api/v1/auth/x")
    );
    expect(local.get("origin")).toBe("http://localhost:3000");
    expect(local.get("referer")).toBe("http://localhost:3000/");

    const preview = buildUpstreamRequestHeaders(
      incoming(),
      new URL("https://preview.vercel.app/api/v1/auth/x")
    );
    expect(preview.get("origin")).toBe("https://preview.vercel.app");
  });
});

describe("withAuthHeaders", () => {
  it("adds Bearer from onchain.token only without a better-auth session cookie", () => {
    const noSession = withAuthHeaders(new Headers(), "tok", "a=1");
    expect(noSession.get("authorization")).toBe("Bearer tok");
    expect(noSession.get("cookie")).toBe("a=1");

    const withSession = withAuthHeaders(
      new Headers(),
      "tok",
      `${SESSION_COOKIE_NAME}=s`
    );
    expect(withSession.has("authorization")).toBe(false);
  });

  it("keeps the client's Authorization but never its x-api-key", () => {
    const out = withAuthHeaders(
      new Headers({ authorization: "Bearer mine", "x-api-key": "client" }),
      "tok",
      ""
    );
    expect(out.get("authorization")).toBe("Bearer mine");
    expect(out.get("x-api-key")).toBe("test-key");
    expect(out.has("cookie")).toBe(false);
  });

  it("drops a client x-api-key even when the server has no key configured", () => {
    vi.stubEnv("BACKEND_API_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_API_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_API_KEY", "");
    const out = withAuthHeaders(
      new Headers({ "X-Api-Key": "attacker" }),
      null,
      ""
    );
    expect(out.has("x-api-key")).toBe(false);
  });

  it("adds the server API key when absent", () => {
    expect(withAuthHeaders(new Headers(), null, "").get("x-api-key")).toBe(
      "test-key"
    );
  });
});

describe("isBackendOrigin", () => {
  it("accepts only the backend's exact origin", () => {
    expect(isBackendOrigin(`${BACKEND}/auth/callback?x=1`, BACKEND)).toBe(true);
    expect(isBackendOrigin("https://backend.test/other", BACKEND)).toBe(true);
  });

  it.each([
    ["another host", "https://evil.example/x"],
    ["a look-alike suffix", "https://backend.test.evil.example/x"],
    ["a look-alike prefix", "https://evilbackend.test/x"],
    ["userinfo pointing elsewhere", "https://backend.test@evil.example/x"],
    ["a different port", "https://backend.test:8443/x"],
    ["a scheme downgrade", "http://backend.test/x"],
    ["cloud metadata", "http://169.254.169.254/latest/meta-data"],
    ["localhost", "http://127.0.0.1:3333/x"],
    // Assembled so lint does not flag a literal script URL in the test.
    ["a script url", `${"java"}script:alert(1)`],
    ["file:", "file:///etc/passwd"],
    ["data:", "data:text/html,hi"],
    ["a relative path (must be absolutized first)", "/auth/callback"],
    ["garbage", "not a url"],
    ["empty", ""],
  ])("rejects %s", (_label, candidate) => {
    expect(isBackendOrigin(candidate, BACKEND)).toBe(false);
  });

  it("rejects everything when the backend URL itself is malformed", () => {
    expect(isBackendOrigin("https://backend.test/x", "::nope::")).toBe(false);
  });
});

describe("stripUpstreamResponseHeaders", () => {
  it("drops hop-by-hop, encoding and Set-Cookie headers", () => {
    const out = stripUpstreamResponseHeaders(
      new Headers({
        connection: "close",
        "transfer-encoding": "chunked",
        "content-length": "5",
        "content-encoding": "gzip",
        "set-cookie": "a=b",
        "content-type": "application/json",
      })
    );
    expect([...out.keys()]).toEqual(["content-type"]);
  });
});
