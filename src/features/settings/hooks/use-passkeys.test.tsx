import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PasskeyRecord } from "@/lib/passkey";

import { usePasskeys } from "./use-passkeys";

const { passkey, toast } = vi.hoisted(() => ({
  passkey: {
    listPasskeys: vi.fn(),
    getSecurityStatus: vi.fn(),
    registerPasskey: vi.fn(),
    renamePasskey: vi.fn(),
    deletePasskey: vi.fn(),
    isWebAuthnSupported: vi.fn(),
  },
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@/lib/passkey", () => passkey);
vi.mock("sonner", () => ({ toast }));

const record: PasskeyRecord = {
  id: "pk_1",
  name: "Mac",
  deviceType: "platform",
  backedUp: false,
  createdAt: null,
};

const setup = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => usePasskeys(), { wrapper });
};

describe("usePasskeys", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    passkey.isWebAuthnSupported.mockReturnValue(true);
    passkey.listPasskeys.mockResolvedValue([record]);
  });

  it("moves from loading to the list", async () => {
    const { result } = setup();
    expect(result.current.view).toBe("loading");
    await waitFor(() => expect(result.current.view).toBe("list"));
    expect(result.current.passkeys).toEqual([record]);
    expect(result.current.showHeaderAddButton).toBe(true);
  });

  it("shows the empty state and hides the header button then", async () => {
    passkey.listPasskeys.mockResolvedValue([]);
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe("empty"));
    expect(result.current.passkeys).toEqual([]);
    expect(result.current.showHeaderAddButton).toBe(false);
  });

  it("shows the error state when the list rejects", async () => {
    passkey.listPasskeys.mockRejectedValue(new Error("down"));
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe("error"));
  });

  it("hides the add button in a browser without WebAuthn", async () => {
    passkey.isWebAuthnSupported.mockReturnValue(false);
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe("list"));
    expect(result.current.webAuthnSupported).toBe(false);
    expect(result.current.showHeaderAddButton).toBe(false);
  });

  it("registers a passkey, closes the form and refreshes the list", async () => {
    passkey.registerPasskey.mockResolvedValue(record);
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe("list"));
    act(() => result.current.startAdding());
    expect(result.current.isAdding).toBe(true);
    expect(result.current.showHeaderAddButton).toBe(false);

    act(() => result.current.submitAdd("Work"));
    await waitFor(() => expect(result.current.isAdding).toBe(false));
    expect(passkey.registerPasskey).toHaveBeenCalledWith("Work");
    expect(toast.success).toHaveBeenCalledWith("Passkey added");
    await waitFor(() => expect(passkey.listPasskeys).toHaveBeenCalledTimes(2));
  });

  it("ignores a second submit while registering", async () => {
    let finish!: () => void;
    passkey.registerPasskey.mockReturnValue(
      new Promise<void>((resolve) => {
        finish = resolve;
      })
    );
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe("list"));
    act(() => result.current.submitAdd("A"));
    await waitFor(() => expect(result.current.addPending).toBe(true));
    act(() => result.current.submitAdd("B"));
    expect(passkey.registerPasskey).toHaveBeenCalledTimes(1);
    await act(async () => finish());
  });

  it("keeps the form open and toasts the fallback when registering fails", async () => {
    passkey.registerPasskey.mockRejectedValue("denied");
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe("list"));
    act(() => result.current.startAdding());
    act(() => result.current.submitAdd("Work"));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to add passkey")
    );
    expect(result.current.isAdding).toBe(true);
  });

  it("toasts the error's own message when renaming fails", async () => {
    passkey.renamePasskey.mockRejectedValue(new Error("Name taken"));
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe("list"));
    act(() => result.current.rename("pk_1", "Dup"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Name taken"));
    expect(passkey.renamePasskey).toHaveBeenCalledWith("pk_1", "Dup");
  });

  it("removes a passkey and toasts the fallback on failure", async () => {
    passkey.deletePasskey.mockRejectedValue(new Error("   "));
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe("list"));
    act(() => result.current.remove("pk_1"));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to delete passkey")
    );
    expect(passkey.deletePasskey).toHaveBeenCalledWith("pk_1");
  });

  it("flags only the row being renamed or deleted", async () => {
    let finish!: () => void;
    passkey.deletePasskey.mockReturnValue(
      new Promise<void>((resolve) => {
        finish = resolve;
      })
    );
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe("list"));
    expect(result.current.deletingId).toBeNull();
    act(() => result.current.remove("pk_1"));
    await waitFor(() => expect(result.current.deletingId).toBe("pk_1"));
    expect(result.current.renamingId).toBeNull();
    await act(async () => finish());
  });
});
