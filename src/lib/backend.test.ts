/**
 * @vitest-environment node
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { getBackendApiKey, setServerApiKey } from "./backend";

const stubKeys = (keys: Record<string, string>) => {
  vi.stubEnv("BACKEND_API_KEY", "");
  vi.stubEnv("NEXT_PUBLIC_BACKEND_API_KEY", "");
  vi.stubEnv("NEXT_PUBLIC_API_KEY", "");
  for (const [k, v] of Object.entries(keys)) vi.stubEnv(k, v);
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getBackendApiKey", () => {
  it("reads the server-only key", () => {
    stubKeys({ BACKEND_API_KEY: "server-key" });
    expect(getBackendApiKey()).toBe("server-key");
  });

  it("never falls back to a NEXT_PUBLIC_* key, which ships to the browser", () => {
    stubKeys({
      NEXT_PUBLIC_BACKEND_API_KEY: "public-1",
      NEXT_PUBLIC_API_KEY: "public-2",
    });
    expect(getBackendApiKey()).toBeUndefined();
  });

  it("prefers the server key even when a public one is also set", () => {
    stubKeys({ BACKEND_API_KEY: "server-key", NEXT_PUBLIC_API_KEY: "public" });
    expect(getBackendApiKey()).toBe("server-key");
  });

  it("treats a blank or whitespace key as missing", () => {
    stubKeys({ BACKEND_API_KEY: "   " });
    expect(getBackendApiKey()).toBeUndefined();
  });
});

describe("setServerApiKey", () => {
  it("replaces a key the browser sent with the server's", () => {
    stubKeys({ BACKEND_API_KEY: "server-key" });
    const headers = new Headers({ "x-api-key": "client-key" });
    setServerApiKey(headers);
    expect(headers.get("x-api-key")).toBe("server-key");
  });

  it("strips a browser key when the server has none, rather than forwarding it", () => {
    stubKeys({});
    const headers = new Headers({ "X-Api-Key": "client-key" });
    setServerApiKey(headers);
    expect(headers.has("x-api-key")).toBe(false);
  });

  it("does not forward a public key when the server key is missing", () => {
    stubKeys({ NEXT_PUBLIC_API_KEY: "public" });
    const headers = new Headers();
    setServerApiKey(headers);
    expect(headers.has("x-api-key")).toBe(false);
  });

  it("leaves every other header alone", () => {
    stubKeys({ BACKEND_API_KEY: "server-key" });
    const headers = new Headers({ authorization: "Bearer t", "x-org-id": "o" });
    setServerApiKey(headers);
    expect(headers.get("authorization")).toBe("Bearer t");
    expect(headers.get("x-org-id")).toBe("o");
  });
});
