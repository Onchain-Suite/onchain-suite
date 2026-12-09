/**
 * @vitest-environment node
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AuthProxyContext } from "./context";
import {
  handleOAuthAuthorize,
  isOAuthAuthorizeRequest,
} from "./oauth-authorize";

const ctx = (): AuthProxyContext =>
  ({
    url: new URL(
      "https://app.onchainsuite.com/api/v1/auth/oauth2/authorize?x=1"
    ),
    targetUrl: "https://api.onchainsuite.com/api/v1/auth/oauth2/authorize?x=1",
    upstreamHeaders: new Headers({ cookie: "s=1" }),
  }) as unknown as AuthProxyContext;

afterEach(() => vi.unstubAllGlobals());

describe("isOAuthAuthorizeRequest", () => {
  it("matches only GET oauth2/authorize", () => {
    expect(isOAuthAuthorizeRequest("GET", ["oauth2", "authorize"])).toBe(true);
    expect(isOAuthAuthorizeRequest("POST", ["oauth2", "authorize"])).toBe(
      false
    );
    expect(isOAuthAuthorizeRequest("GET", ["oauth2", "consent"])).toBe(false);
  });
});

describe("handleOAuthAuthorize", () => {
  it("passes the backend's redirect through instead of following it", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: {
          location:
            "https://app.onchainsuite.com/oauth/workspace?client_id=c&sig=s",
        },
      })
    );
    vi.stubGlobal("fetch", fetchMock);
    const res = await handleOAuthAuthorize(ctx());
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ redirect: "manual" });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(
      "https://app.onchainsuite.com/oauth/workspace?client_id=c&sig=s"
    );
  });

  it("returns the backend's own error page when there is no redirect", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response('{"error":"invalid_client"}', {
          status: 400,
          headers: { "content-type": "application/json" },
        })
      )
    );
    const res = await handleOAuthAuthorize(ctx());
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid_client" });
  });

  it("answers 502 when the backend is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect((await handleOAuthAuthorize(ctx())).status).toBe(502);
  });
});
