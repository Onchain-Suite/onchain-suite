import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAiSettings } from "./use-ai-settings";

const roleState = vi.hoisted(() => ({ role: "OWNER" as string | null }));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: roleState.role, loading: false }),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const service = vi.hoisted(() => ({ getAi: vi.fn(), updateAi: vi.fn() }));
vi.mock("@/settings/messaging-settings.service", () => ({
  messagingSettingsService: service,
}));

const saved = { enabled: false, who: "admins" as const };

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useAiSettings(), { wrapper });
}

describe("useAiSettings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    roleState.role = "OWNER";
    service.getAi.mockResolvedValue(saved);
  });

  it("starts on for everyone, not dirty, while loading", () => {
    const { result } = setup();
    expect(result.current.isPending).toBe(true);
    expect(result.current.draft).toEqual({ enabled: true, who: "everyone" });
    expect(result.current.isDirty).toBe(false);
  });

  it("seeds from the saved settings, keeping a real false", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.settings).toEqual(saved));
    expect(result.current.draft).toEqual({ enabled: false, who: "admins" });
    expect(result.current.isDirty).toBe(false);
  });

  it("reports a failed load and can retry", async () => {
    service.getAi.mockRejectedValueOnce(new Error("down"));
    const { result } = setup();
    await waitFor(() => expect(result.current.isError).toBe(true));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.settings).toEqual(saved));
  });

  it("is dirty after either edit", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.settings).toBeDefined());
    act(() => result.current.setWho("everyone"));
    expect(result.current.isDirty).toBe(true);
    act(() => result.current.setWho("admins"));
    expect(result.current.isDirty).toBe(false);
    act(() => result.current.setEnabled(true));
    expect(result.current.isDirty).toBe(true);
  });

  it("saves the draft and re-seeds from the response", async () => {
    const next = { enabled: true, who: "everyone" as const };
    service.updateAi.mockResolvedValue(next);
    const { result } = setup();
    await waitFor(() => expect(result.current.settings).toBeDefined());
    act(() => result.current.setEnabled(true));
    act(() => result.current.setWho("everyone"));
    act(() => result.current.save());
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("AI settings saved.")
    );
    expect(service.updateAi).toHaveBeenCalledWith({
      enabled: true,
      who: "everyone",
    });
    await waitFor(() => expect(result.current.settings).toEqual(next));
    expect(result.current.isDirty).toBe(false);
  });

  it("toasts the message of a failed save, or the fallback", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.settings).toBeDefined());
    service.updateAi.mockRejectedValueOnce(new Error("Plan limit"));
    act(() => result.current.save());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Plan limit"));
    service.updateAi.mockRejectedValueOnce(null);
    act(() => result.current.save());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Couldn't save the AI settings.")
    );
  });

  it("lets only owners and admins edit", () => {
    roleState.role = "MEMBER";
    expect(setup().result.current.canEdit).toBe(false);
    roleState.role = "ADMIN";
    expect(setup().result.current.canEdit).toBe(true);
  });
});
