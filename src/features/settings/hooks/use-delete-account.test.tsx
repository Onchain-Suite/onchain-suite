import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDeleteAccount } from "./use-delete-account";

const { apiClient, signOut, toast, orgContext } = vi.hoisted(() => ({
  apiClient: { delete: vi.fn() },
  signOut: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
  orgContext: vi.fn(),
}));
vi.mock("@/lib/api-client", () => ({ apiClient }));
vi.mock("@/lib/auth-client", () => ({ signOut }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/layout/components/org-switcher-context", () => ({
  useOrgSwitcherContextOptional: orgContext,
}));

const setup = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useDeleteAccount(), { wrapper });
};

describe("useDeleteAccount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    orgContext.mockReturnValue(null);
  });

  it("lists no workspaces without an org switcher", () => {
    expect(setup().result.current.workspaces).toEqual([]);
  });

  it("names the workspaces the account belongs to", () => {
    orgContext.mockReturnValue({
      organizations: [
        { id: "a", name: " Acme " },
        { id: "b", name: "" },
      ],
    });
    expect(setup().result.current.workspaces).toEqual([
      { id: "a", name: "Acme" },
    ]);
  });

  it("only confirms once the exact word is typed", () => {
    const { result } = setup();
    expect(result.current.canConfirm).toBe(false);
    act(() => result.current.setConfirmText("delete"));
    expect(result.current.canConfirm).toBe(false);
    act(() => result.current.setConfirmText("  DELETE  "));
    expect(result.current.canConfirm).toBe(true);
  });

  it("clears the typed word each time the dialog opens", () => {
    const { result } = setup();
    act(() => result.current.setConfirmText("DELETE"));
    act(() => result.current.openDialog());
    expect(result.current.open).toBe(true);
    expect(result.current.confirmText).toBe("");
  });

  it("deletes the account then signs out", async () => {
    apiClient.delete.mockResolvedValue({});
    const { result } = setup();
    act(() => result.current.confirm());
    await waitFor(() => expect(signOut).toHaveBeenCalled());
    expect(apiClient.delete).toHaveBeenCalledWith("/auth/account");
    expect(toast.success).toHaveBeenCalledWith("Your account has been deleted");
  });

  it("explains the ownership transfer and does not sign out", async () => {
    apiClient.delete.mockRejectedValue(
      Object.assign(new Error("Bad request"), {
        response: { data: { error: { code: "TRANSFER_OWNERSHIP_REQUIRED" } } },
      })
    );
    const { result } = setup();
    act(() => result.current.confirm());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Transfer ownership")
      )
    );
    expect(signOut).not.toHaveBeenCalled();
  });

  it("toasts a fallback for a non-Error rejection", async () => {
    apiClient.delete.mockRejectedValue("nope");
    const { result } = setup();
    act(() => result.current.confirm());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to delete account")
    );
  });
});
