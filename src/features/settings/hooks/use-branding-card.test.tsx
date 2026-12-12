import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useBrandingCard } from "./use-branding-card";
import { accountKeys } from "@/settings/account.queries";

const org = vi.hoisted(() => ({ id: "org-1" as string | null }));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({
    organizationId: org.id,
    orgHeaders: org.id ? { "x-org-id": org.id } : undefined,
  }),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock("@/lib/api-client", () => ({ apiClient: api }));

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { invalidate, ...renderHook(() => useBrandingCard(), { wrapper }) };
}

describe("useBrandingCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    org.id = "org-1";
    api.get.mockResolvedValue({ data: { brandColor: "#112233" } });
  });

  it("falls back to the default accent and no logo before data loads", () => {
    const { result } = setup();
    expect(result.current.accent).toBe("#FF6828");
    expect(result.current.logoUrl).toBeNull();
    expect(result.current.hasOrg).toBe(true);
  });

  it("uses the saved accent once loaded", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.accent).toBe("#112233"));
  });

  it("keeps the default accent when the load fails", async () => {
    api.get.mockRejectedValue(new Error("down"));
    const { result } = setup();
    await waitFor(() => expect(api.get).toHaveBeenCalled());
    expect(result.current.accent).toBe("#FF6828");
  });

  it("reports no org and does not fetch", () => {
    org.id = null;
    const { result } = setup();
    expect(result.current.hasOrg).toBe(false);
    expect(api.get).not.toHaveBeenCalled();
  });

  it("opens and closes both dialogs independently", () => {
    const { result } = setup();
    act(() => result.current.setLogoModalOpen(true));
    expect(result.current.logoModalOpen).toBe(true);
    expect(result.current.colorOpen).toBe(false);
    act(() => result.current.openColorPicker());
    expect(result.current.colorOpen).toBe(true);
    act(() => result.current.setColorOpen(false));
    expect(result.current.colorOpen).toBe(false);
    expect(result.current.logoModalOpen).toBe(true);
  });

  it("saves the accent, toasts and refreshes the branding", async () => {
    api.put.mockResolvedValue({ data: {} });
    const { result, invalidate } = setup();
    act(() => result.current.saveAccent("#abcdef"));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Accent colour updated")
    );
    expect(api.put).toHaveBeenCalledWith(
      "/organization/branding/colors",
      { brandColor: "#abcdef" },
      { headers: { "x-org-id": "org-1" } }
    );
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: accountKeys.branding("org-1"),
    });
  });

  it("toasts the error message, or a fallback, when the save fails", async () => {
    const { result } = setup();
    api.put.mockRejectedValueOnce(new Error("Invalid colour"));
    act(() => result.current.saveAccent("bad"));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Invalid colour")
    );
    api.put.mockRejectedValueOnce("nope");
    act(() => result.current.saveAccent("bad"));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't update the accent colour"
      )
    );
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("refreshBranding invalidates the org's branding query", async () => {
    const { result, invalidate } = setup();
    await act(async () => {
      await result.current.refreshBranding();
    });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: accountKeys.branding("org-1"),
    });
  });
});
