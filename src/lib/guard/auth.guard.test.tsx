import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthGuard } from "./auth.guard";

// Next's redirect() never returns: it throws a NEXT_REDIRECT error that the
// framework catches. Mocking it the same way is what exposes a redirect that
// a surrounding try/catch swallows.
class RedirectError extends Error {
  constructor(readonly url: string) {
    super("NEXT_REDIRECT");
  }
}

const { getSession, fetchWithTimeout, headers } = vi.hoisted(() => ({
  getSession: vi.fn(),
  fetchWithTimeout: vi.fn(),
  headers: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new RedirectError(url);
  },
}));
vi.mock("next/headers", () => ({ headers }));
vi.mock("@/lib/auth-session", () => ({ getSession }));
vi.mock("@/lib/server-fetch", () => ({ fetchWithTimeout }));

const orgListResponse = (data: unknown, ok = true) =>
  ({ ok, json: async () => ({ success: true, data }) }) as Response;

const render = () =>
  AuthGuard({ children: "dashboard", requireOrganization: true });

const redirectOf = async (promise: Promise<unknown>) => {
  try {
    await promise;
    return null;
  } catch (error) {
    if (error instanceof RedirectError) return error.url;
    throw error;
  }
};

describe("AuthGuard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSession.mockResolvedValue({ user: { id: "u1", email: "a@b.co" } });
    headers.mockResolvedValue(new Headers({ host: "localhost:3000" }));
  });

  it("sends a signed-out visitor to sign-in", async () => {
    getSession.mockResolvedValue(null);
    expect(await redirectOf(render())).toBe("/auth/signin");
  });

  it("sends a signed-in user with no organization to onboarding", async () => {
    fetchWithTimeout.mockResolvedValue(orgListResponse([]));
    expect(await redirectOf(render())).toBe("/onboarding?reason=missing_org");
  });

  it("lets a user with an organization through", async () => {
    fetchWithTimeout.mockResolvedValue(orgListResponse([{ id: "org1" }]));
    expect(await redirectOf(render())).toBeNull();
  });

  it("skips the org lookup when the onboarding cookie is set", async () => {
    headers.mockResolvedValue(
      new Headers({ cookie: "onchain.onboardingComplete=1" })
    );
    expect(await redirectOf(render())).toBeNull();
    expect(fetchWithTimeout).not.toHaveBeenCalled();
  });

  it("fails open when the org lookup errors or times out", async () => {
    fetchWithTimeout.mockRejectedValue(new Error("timeout"));
    expect(await redirectOf(render())).toBeNull();
  });

  it("fails open when the org lookup returns an error status", async () => {
    fetchWithTimeout.mockResolvedValue(orgListResponse([], false));
    expect(await redirectOf(render())).toBeNull();
  });
});
