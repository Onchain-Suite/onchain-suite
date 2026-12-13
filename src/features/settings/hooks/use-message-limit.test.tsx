import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useMessageLimit } from "./use-message-limit";

const roleState = vi.hoisted(() => ({ role: "OWNER" as string | null }));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: roleState.role, loading: false }),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const service = vi.hoisted(() => ({
  getFrequencyCap: vi.fn(),
  updateFrequencyCap: vi.fn(),
}));
vi.mock("@/settings/messaging-settings.service", () => ({
  messagingSettingsService: service,
}));

const saved = { enabled: true, maxPerContact: 3, windowDays: 7 };

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useMessageLimit(), { wrapper });
}

describe("useMessageLimit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    roleState.role = "OWNER";
    service.getFrequencyCap.mockResolvedValue(saved);
  });

  it("starts with the fallback draft and is not dirty while loading", () => {
    const { result } = setup();
    expect(result.current.isPending).toBe(true);
    expect(result.current.draft).toEqual({
      enabled: false,
      maxText: "3",
      daysText: "7",
    });
    expect(result.current.isDirty).toBe(false);
    expect(result.current.hidden).toBe(false);
  });

  it("seeds the draft from the saved limit", async () => {
    service.getFrequencyCap.mockResolvedValue({
      enabled: true,
      maxPerContact: 12,
      windowDays: 30,
    });
    const { result } = setup();
    await waitFor(() => expect(result.current.settings).toBeTruthy());
    expect(result.current.draft).toEqual({
      enabled: true,
      maxText: "12",
      daysText: "30",
    });
    expect(result.current.isDirty).toBe(false);
  });

  it("is hidden on a backend that does not serve the setting (null)", async () => {
    service.getFrequencyCap.mockResolvedValue(null);
    const { result } = setup();
    await waitFor(() => expect(result.current.hidden).toBe(true));
    expect(result.current.isDirty).toBe(false);
  });

  it("is not hidden when the load failed", async () => {
    service.getFrequencyCap.mockRejectedValue(new Error("down"));
    const { result } = setup();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.hidden).toBe(false);
  });

  it("validates each box and blocks an invalid draft", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.settings).toBeTruthy());
    act(() => result.current.patchDraft({ maxText: "0" }));
    expect(result.current.maxValid).toBe(false);
    expect(result.current.daysValid).toBe(true);
    expect(result.current.isValid).toBe(false);
    act(() => result.current.patchDraft({ maxText: "3", daysText: "91" }));
    expect(result.current.daysValid).toBe(false);
  });

  it("saves only the valid numbers and caches the result", async () => {
    const next = { enabled: false, maxPerContact: 3, windowDays: 7 };
    service.updateFrequencyCap.mockResolvedValue(next);
    const { result } = setup();
    await waitFor(() => expect(result.current.settings).toBeTruthy());
    act(() => result.current.patchDraft({ enabled: false }));
    expect(result.current.isDirty).toBe(true);
    act(() => result.current.save());
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Message limit saved.")
    );
    expect(service.updateFrequencyCap).toHaveBeenCalledWith({
      enabled: false,
      maxPerContact: 3,
      windowDays: 7,
    });
    await waitFor(() => expect(result.current.settings).toEqual(next));
    expect(result.current.isDirty).toBe(false);
  });

  it("leaves an invalid number out of the request", async () => {
    service.updateFrequencyCap.mockResolvedValue(saved);
    const { result } = setup();
    await waitFor(() => expect(result.current.settings).toBeTruthy());
    act(() => result.current.patchDraft({ daysText: "" }));
    act(() => result.current.save());
    await waitFor(() => expect(service.updateFrequencyCap).toHaveBeenCalled());
    expect(service.updateFrequencyCap).toHaveBeenCalledWith({
      enabled: true,
      maxPerContact: 3,
    });
  });

  it("toasts the error message, or a fallback for a non-Error rejection", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.settings).toBeTruthy());
    service.updateFrequencyCap.mockRejectedValueOnce(new Error("Denied"));
    act(() => result.current.save());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Denied"));
    service.updateFrequencyCap.mockRejectedValueOnce(undefined);
    act(() => result.current.save());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't save the message limit."
      )
    );
  });

  it("does not let a member edit", () => {
    roleState.role = "MEMBER";
    expect(setup().result.current.canEdit).toBe(false);
  });
});
