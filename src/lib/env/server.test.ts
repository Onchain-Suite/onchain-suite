// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const load = async () => {
  vi.resetModules();
  return import("./server");
};

const REQUIRED = ["BACKEND_API_KEY", "PAYLOAD_SECRET", "DATABASE_URI"];

describe("serverEnv", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("fails a production deploy that is missing a required secret, by name", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("BACKEND_API_KEY", "key");
    vi.stubEnv("PAYLOAD_SECRET", "");
    vi.stubEnv("DATABASE_URI", "postgres://db");

    await expect(load()).rejects.toThrow(
      "Missing or invalid environment variables: PAYLOAD_SECRET"
    );
  });

  it("passes a production deploy with every required secret", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    for (const name of REQUIRED) vi.stubEnv(name, "set");

    const { serverEnv } = await load();
    expect(serverEnv.BACKEND_API_KEY).toBe("set");
  });

  it("does not require secrets outside a production deploy", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    for (const name of REQUIRED) vi.stubEnv(name, "");

    await expect(load()).resolves.toBeDefined();
  });

  it("rejects a malformed URL anywhere", async () => {
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("BACKEND_URL", "api.onchainsuite.com");

    await expect(load()).rejects.toThrow("BACKEND_URL");
  });

  it("never puts a value in the error", async () => {
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "not-a-url-secretish");

    await expect(load()).rejects.toThrow(
      expect.objectContaining({
        message: expect.not.stringContaining("secretish"),
      })
    );
  });
});
