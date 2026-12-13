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
  next: string,
  confirm = next
) => {
  act(() => result.current.startEditing());
  act(() => result.current.setCurrentPassword(current));
  act(() => result.current.setNewPassword(next));
  act(() => result.current.setConfirmPassword(confirm));
};

describe("usePasswordChange", () => {
  beforeEach(() => vi.clearAllMocks());

  it("starts closed and empty", () => {
    const { result } = setup();
    expect(result.current).toMatchObject({
      isEditing: false,
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
      loading: false,
      errors: {},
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

  it("shows inline errors only after a submit attempt, then keeps them live", () => {
    const { result } = setup();
    fill(result, "old-secret", "short", "short");
    expect(result.current.errors).toEqual({});
    act(() => result.current.submit());
    expect(result.current.errors).toEqual({
      newPassword: "Use at least 8 characters",
    });
    act(() => result.current.setNewPassword("long-enough-1"));
    expect(result.current.errors).toEqual({
      confirmPassword: "Passwords do not match",
    });
    act(() => result.current.setConfirmPassword("long-enough-1"));
    expect(result.current.errors).toEqual({});
    expect(authClient.changePassword).not.toHaveBeenCalled();
  });

  it.each([
    ["too short", "old-secret", "abcdefg", "abcdefg"],
    ["mismatched", "old-secret", "new-secret-1", "new-secret-2"],
    [
      "the same as the current one",
      "same-secret",
      "same-secret",
      "same-secret",
    ],
  ])("does not call the API when the new password is %s", (_n, c, n, conf) => {
    const { result } = setup();
    fill(result, c, n, conf);
    act(() => result.current.submit());
    expect(authClient.changePassword).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    expect(result.current.isEditing).toBe(true);
    expect(result.current.errors).not.toEqual({});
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
    expect(result.current.confirmPassword).toBe("");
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

  it("cancel closes and clears every field and error", () => {
    const { result } = setup();
    fill(result, "a", "b");
    act(() => result.current.submit());
    act(() => result.current.cancel());
    expect(result.current).toMatchObject({
      isEditing: false,
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
      errors: {},
    });
  });

  // better-auth reports a wrong password or a rate limit as a RESOLVED
  // { error }; that is a failure (was a bug: it used to report success).
  it.each([
    [
      "a wrong current password",
      { status: 400, message: "Invalid password" },
      "Invalid password",
    ],
    [
      "a rate limit",
      { status: 429, message: "Too many requests" },
      "Too many requests",
    ],
    [
      "an error without a message",
      { status: 500 },
      "Couldn't change your password",
    ],
  ])(
    "treats a resolved { error } (%s) as a failure",
    async (_n, error, message) => {
      authClient.changePassword.mockResolvedValue({ data: null, error });
      const { result } = setup();
      fill(result, "wrong", "new-secret-1");
      act(() => result.current.submit());
      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message));
      expect(toast.success).not.toHaveBeenCalled();
      expect(result.current.isEditing).toBe(true);
      expect(result.current.currentPassword).toBe("wrong");
      expect(result.current.newPassword).toBe("new-secret-1");
      expect(result.current.confirmPassword).toBe("new-secret-1");
      expect(result.current.loading).toBe(false);
    }
  );
});
