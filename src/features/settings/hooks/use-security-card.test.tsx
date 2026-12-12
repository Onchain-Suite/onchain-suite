import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSecurityCard } from "./use-security-card";

const { authClient, passkey, profile } = vi.hoisted(() => ({
  authClient: { changePassword: vi.fn(), getSession: vi.fn() },
  passkey: { getSecurityStatus: vi.fn() },
  profile: vi.fn(),
}));
vi.mock("@/lib/auth-client", () => ({ authClient }));
vi.mock("@/lib/passkey", () => passkey);
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/settings/hooks/use-user-profile", () => ({
  useUserProfile: profile,
}));

const state = (over: Record<string, unknown> = {}) => ({
  data: { twoFactorEnabled: true, passwordChangedAt: "2026-07-15T12:00:00Z" },
  isPending: false,
  isError: false,
  refetch: vi.fn().mockResolvedValue(undefined),
  ...over,
});

const setup = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useSecurityCard(), { wrapper });
};

describe("useSecurityCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    profile.mockReturnValue(state());
    passkey.getSecurityStatus.mockResolvedValue({ twoFactorAllowed: true });
    authClient.getSession.mockResolvedValue({});
  });

  it("hides 2FA until the backend says it is allowed", async () => {
    const { result } = setup();
    expect(result.current.twoFactor.allowed).toBe(false);
    await waitFor(() => expect(result.current.twoFactor.allowed).toBe(true));
  });

  it("keeps 2FA hidden for non-owners and when the status read fails", async () => {
    passkey.getSecurityStatus.mockResolvedValue({ twoFactorAllowed: false });
    const { result } = setup();
    await waitFor(() => expect(passkey.getSecurityStatus).toHaveBeenCalled());
    expect(result.current.twoFactor.allowed).toBe(false);
  });

  it("keeps 2FA hidden when the status read rejects", async () => {
    passkey.getSecurityStatus.mockRejectedValue(new Error("down"));
    const { result } = setup();
    await waitFor(() => expect(passkey.getSecurityStatus).toHaveBeenCalled());
    expect(result.current.twoFactor.allowed).toBe(false);
  });

  it("derives the view, 2FA state and the password date from the profile", () => {
    const { result } = setup();
    expect(result.current.view).toBe("summary");
    expect(result.current.twoFactor.enabled).toBe(true);
    expect(result.current.passwordChangedLabel).toContain("2026");
  });

  it("defaults to disabled and no date while the profile is missing", () => {
    profile.mockReturnValue(state({ data: undefined, isPending: true }));
    const { result } = setup();
    expect(result.current.view).toBe("loading");
    expect(result.current.twoFactor.enabled).toBe(false);
    expect(result.current.passwordChangedLabel).toBeNull();
  });

  it("shows the editor once password editing starts, and the error over it", () => {
    const { result, rerender } = setup();
    act(() => result.current.password.startEditing());
    expect(result.current.view).toBe("editing");
    profile.mockReturnValue(state({ isError: true }));
    rerender();
    expect(result.current.view).toBe("error");
    expect(result.current.password.isEditing).toBe(true);
  });

  it("opens the 2FA modal", () => {
    const { result } = setup();
    act(() => result.current.twoFactor.openModal());
    expect(result.current.twoFactor.modalOpen).toBe(true);
  });

  it("refreshes the session then the profile after a 2FA change", async () => {
    const refetch = vi.fn().mockResolvedValue(undefined);
    profile.mockReturnValue(state({ refetch }));
    const { result } = setup();
    await act(() => result.current.twoFactor.refreshStatus());
    expect(authClient.getSession).toHaveBeenCalled();
    expect(refetch).toHaveBeenCalled();
  });

  it("still refetches the profile when the session refresh rejects", async () => {
    authClient.getSession.mockRejectedValue(new Error("expired"));
    const refetch = vi.fn().mockResolvedValue(undefined);
    profile.mockReturnValue(state({ refetch }));
    const { result } = setup();
    await act(() => result.current.twoFactor.refreshStatus());
    expect(refetch).toHaveBeenCalled();
  });
});
