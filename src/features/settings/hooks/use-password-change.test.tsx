import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { usePasswordChange } from "./use-password-change";

const { authClient, toast } = vi.hoisted(() => ({
  authClient: { changePassword: vi.fn() },
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@/lib/auth-client", () => ({ authClient }));
vi.mock("sonner", () => ({ toast }));

const setup = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => usePasswordChange(), { wrapper });
};

const fill = (
  result: ReturnType<typeof setup>["result"],
  current: string,
  next: string
) => {
  act(() => result.current.startEditing());
  act(() => result.current.setCurrentPassword(current));
  act(() => result.current.setNewPassword(next));
};

describe("usePasswordChange", () => {
  beforeEach(() => vi.clearAllMocks());

  it("starts closed and empty", () => {
    const { result } = setup();
    expect(result.current).toMatchObject({
      isEditing: false,
      currentPassword: "",
      newPassword: "",
      loading: false,
    });
  });

  it.each([
    ["", "new-secret"],
    ["old-secret", ""],
    ["", ""],
  ])("refuses %j / %j without calling the API", (current, next) => {
    const { result } = setup();
    fill(result, current, next);
    act(() => result.current.submit());
    expect(toast.error).toHaveBeenCalledWith(
      "Please fill in both password fields"
    );
    expect(authClient.changePassword).not.toHaveBeenCalled();
    expect(result.current.isEditing).toBe(true);
  });

  it("changes the password, revokes other sessions, then closes and clears", async () => {
    authClient.changePassword.mockResolvedValue({ data: {} });
    const { result } = setup();
    fill(result, "old-secret", "new-secret");
    act(() => result.current.submit());
    await waitFor(() => expect(result.current.isEditing).toBe(false));
    expect(authClient.changePassword).toHaveBeenCalledWith({
      currentPassword: "old-secret",
      newPassword: "new-secret",
      revokeOtherSessions: true,
    });
    expect(toast.success).toHaveBeenCalledWith("Password changed successfully");
    expect(result.current.currentPassword).toBe("");
    expect(result.current.newPassword).toBe("");
  });

  it("keeps the editor and the typed values when the request rejects", async () => {
    authClient.changePassword.mockRejectedValue(new Error("offline"));
    const { result } = setup();
    fill(result, "old-secret", "new-secret");
    act(() => result.current.submit());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to change password")
    );
    expect(result.current.isEditing).toBe(true);
    expect(result.current.currentPassword).toBe("old-secret");
    expect(result.current.loading).toBe(false);
  });

  it("cancel closes and clears both fields", () => {
    const { result } = setup();
    fill(result, "a", "b");
    act(() => result.current.cancel());
    expect(result.current).toMatchObject({
      isEditing: false,
      currentPassword: "",
      newPassword: "",
    });
  });

  // Characterization of the pre-refactor behaviour: better-auth reports a
  // wrong password as a RESOLVED { error }, which still counts as success.
  it("currently treats a resolved { error } as success", async () => {
    authClient.changePassword.mockResolvedValue({
      error: { message: "Invalid password" },
    });
    const { result } = setup();
    fill(result, "wrong", "new-secret");
    act(() => result.current.submit());
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });
});
