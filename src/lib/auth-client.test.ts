import { beforeEach, describe, expect, it, vi } from "vitest";

import { signOut } from "./auth-client";
import { ONBOARDING_COMPLETE_COOKIE } from "./onboarding-cookie";

type SignOutArgs = { fetchOptions: { onSuccess: () => void } };

const { betterAuthSignOut } = vi.hoisted(() => ({
  // Stands in for better-auth's signOut: a successful sign-out runs onSuccess.
  betterAuthSignOut: vi.fn(async ({ fetchOptions }: SignOutArgs) => {
    fetchOptions.onSuccess();
  }),
}));

vi.mock("better-auth/react", () => ({
  createAuthClient: () => ({
    signOut: betterAuthSignOut,
    signIn: { social: vi.fn() },
    useSession: vi.fn(),
  }),
}));
vi.mock("better-auth/client/plugins", () => ({
  organizationClient: () => ({}),
  twoFactorClient: () => ({}),
}));
vi.mock("posthog-js", () => ({ default: { reset: vi.fn() } }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const hasOnboardingCookie = () =>
  document.cookie
    .split(";")
    .some((pair) => pair.trim() === `${ONBOARDING_COMPLETE_COOKIE}=1`);

describe("signOut", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // jsdom does not navigate; stub the post-sign-out redirect to "/".
    vi.spyOn(window, "location", "get").mockReturnValue({
      ...window.location,
      href: "",
    } as Location);
    document.cookie = `${ONBOARDING_COMPLETE_COOKIE}=1; Path=/`;
  });

  it("clears the onboarding cookie so the next account on this browser is checked", async () => {
    // Reproduced in Chrome: account A finished onboarding and signed out, then
    // account B (no org) signed in here and landed on an empty dashboard,
    // because A's cookie made the guard skip the org check.
    expect(hasOnboardingCookie()).toBe(true);

    await signOut();

    expect(betterAuthSignOut).toHaveBeenCalledOnce();
    expect(hasOnboardingCookie()).toBe(false);
  });

  it("keeps the cookie when sign-out fails", async () => {
    betterAuthSignOut.mockRejectedValueOnce(new Error("network"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(signOut()).rejects.toThrow("network");

    // Still signed in, so the device's onboarding evidence stays.
    expect(hasOnboardingCookie()).toBe(true);
  });
});
