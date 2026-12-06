/**
 * @vitest-environment node
 */
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "./route";

const mockedFetch = vi.fn<typeof fetch>();
global.fetch = mockedFetch as unknown as typeof fetch;

const forwardedApiKey = async (clientHeaders: Record<string, string>) => {
  mockedFetch.mockResolvedValue(
    new Response("{}", {
      status: 200,
      headers: { "content-type": "application/json" },
    })
  );
  const req = new NextRequest("http://localhost/api/v1/organization/status", {
    headers: { "x-org-id": "org_1", ...clientHeaders },
  });
  await GET(req, {
    params: Promise.resolve({ path: ["organization", "status"] }),
  });
  const init = mockedFetch.mock.calls[0]?.[1];
  return new Headers(init?.headers).get("x-api-key");
};

describe("API v1 proxy: the backend API key is the server's", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("NEXT_PUBLIC_BACKEND_URL", "http://backend.test/api/v1");
    vi.stubEnv("BACKEND_API_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_API_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_API_KEY", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("replaces a key the browser sent with the server key", async () => {
    vi.stubEnv("BACKEND_API_KEY", "server-key");
    expect(await forwardedApiKey({ "x-api-key": "client-key" })).toBe(
      "server-key"
    );
  });

  it("drops a browser key when no server key is configured", async () => {
    expect(await forwardedApiKey({ "x-api-key": "client-key" })).toBeNull();
  });

  it("never sends a NEXT_PUBLIC_* key upstream", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_KEY", "public-key");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_API_KEY", "public-key-2");
    expect(await forwardedApiKey({})).toBeNull();
  });
});
