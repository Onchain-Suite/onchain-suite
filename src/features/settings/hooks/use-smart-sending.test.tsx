import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSmartSending } from "./use-smart-sending";

const roleState = vi.hoisted(() => ({ role: "OWNER" as string | null }));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: roleState.role, loading: false }),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/campaigns", () => ({ campaignKeys: { all: ["campaigns"] } }));
const service = vi.hoisted(() => ({
  getSettings: vi.fn(),
  updateSettings: vi.fn(),
}));
vi.mock("@/settings/smart-sending.service", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  smartSendingService: service,
}));

const saved = {
  windowHours: 24,
  enabledByDefault: false,
  isCustomWindow: true,
  defaultWindowHours: 10,
};

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, ...renderHook(() => useSmartSending(), { wrapper }) };
}

describe("useSmartSending", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    roleState.role = "OWNER";
    service.getSettings.mockResolvedValue(saved);
  });

  it("is pending, empty and clean before the settings load", () => {
    const { result } = setup();
    expect(result.current.isPending).toBe(true);
    expect(result.current.settings).toBeUndefined();
    expect(result.current.windowText).toBe("");
    expect(result.current.isDirty).toBe(false);
    expect(result.current.showWindowError).toBe(false);
  });

  it("seeds the draft from the loaded settings", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.settings).toEqual(saved));
    expect(result.current.windowText).toBe("24");
    expect(result.current.enabledByDefault).toBe(false);
    expect(result.current.windowIsValid).toBe(true);
    expect(result.current.isDirty).toBe(false);
  });

  it("reports a load failure and retries", async () => {
    service.getSettings.mockRejectedValueOnce(new Error("down"));
    const { result } = setup();
    await waitFor(() => expect(result.current.isError).toBe(true));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.settings).toEqual(saved));
    expect(result.current.isError).toBe(false);
  });

  it("flags an out-of-range window as invalid and shows the error", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.settings).toBeDefined());
    act(() => result.current.setWindowText("0"));
    expect(result.current.windowIsValid).toBe(false);
    expect(result.current.showWindowError).toBe(true);
    // Changed on purpose (was: a blank window did not show the error): a blank
    // window now shows it too.
    act(() => result.current.setWindowText(""));
    expect(result.current.showWindowError).toBe(true);
  });

  it("is dirty after an edit and resets the window to the default", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.settings).toBeDefined());
    act(() => result.current.setEnabledByDefault(true));
    expect(result.current.isDirty).toBe(true);
    act(() => result.current.setEnabledByDefault(false));
    act(() => result.current.resetToDefault());
    expect(result.current.windowText).toBe("10");
    expect(result.current.isDirty).toBe(true);
  });

  it("saves, writes the result to the cache and invalidates campaigns", async () => {
    const next = { ...saved, windowHours: 12 };
    service.updateSettings.mockResolvedValue(next);
    const { result, client } = setup();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    await waitFor(() => expect(result.current.settings).toBeDefined());
    act(() => result.current.setWindowText("12"));
    act(() => result.current.save());
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Smart Sending window set to 12h."
      )
    );
    expect(service.updateSettings).toHaveBeenCalledWith({
      windowHours: 12,
      enabledByDefault: false,
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["campaigns"] });
    await waitFor(() => expect(result.current.settings).toEqual(next));
    expect(result.current.windowText).toBe("12");
    expect(result.current.isDirty).toBe(false);
  });

  it("toasts the error message when the save rejects, and the fallback for a non-Error", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.settings).toBeDefined());
    service.updateSettings.mockRejectedValueOnce(new Error("Nope"));
    act(() => result.current.save());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Nope"));
    service.updateSettings.mockRejectedValueOnce("string failure");
    act(() => result.current.save());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Couldn't save Smart Sending.")
    );
    // The draft survives a failed save.
    expect(result.current.windowText).toBe("24");
  });

  it("only owners and admins can edit", async () => {
    roleState.role = "MEMBER";
    expect(setup().result.current.canEdit).toBe(false);
    roleState.role = null;
    expect(setup().result.current.canEdit).toBe(false);
    roleState.role = "ADMIN";
    expect(setup().result.current.canEdit).toBe(true);
  });

  it("does nothing on reset before the settings load", () => {
    const { result } = setup();
    act(() => result.current.resetToDefault());
    expect(result.current.windowText).toBe("");
  });
});
