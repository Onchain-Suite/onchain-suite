import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useRevealContactEmails } from "./use-reveal-contact-emails";
import { projectSettingsQueries } from "@/settings/project-settings.service";

const { apiClient, toast } = vi.hoisted(() => ({
  apiClient: { get: vi.fn(), put: vi.fn() },
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@/lib/api-client", () => ({ apiClient }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: "org_1" }),
}));

const setup = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return {
    queryClient,
    ...renderHook(() => useRevealContactEmails(), { wrapper }),
  };
};

describe("useRevealContactEmails", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiClient.get.mockResolvedValue({
      data: { data: { revealContactEmails: false } },
    });
  });

  it("reads the saved flag and disables the switch while loading", async () => {
    const { result } = setup();
    expect(result.current.disabled).toBe(true);
    expect(result.current.status).toBe("loading");
    expect(result.current.reveal).toBeUndefined();
    await waitFor(() => expect(result.current.disabled).toBe(false));
    expect(result.current.status).toBe("ready");
    expect(result.current.reveal).toBe(false);
  });

  it("has no value, stays disabled and reports an error when the read fails", async () => {
    apiClient.get.mockRejectedValue(new Error("down"));
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.reveal).toBeUndefined();
    expect(result.current.disabled).toBe(true);
  });

  it("retries the read and recovers", async () => {
    // Persistent: the service also tries a legacy endpoint after a failure.
    apiClient.get.mockRejectedValue(new Error("down"));
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe("error"));
    apiClient.get.mockResolvedValue({
      data: { data: { revealContactEmails: false } },
    });

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.reveal).toBe(false);
    expect(result.current.disabled).toBe(false);
  });

  it("treats a loaded response without the flag as shown (the backend default)", async () => {
    apiClient.get.mockResolvedValue({ data: { data: {} } });
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.reveal).toBe(true);
  });

  it("saves the flag, updates the cache and toasts", async () => {
    apiClient.put.mockResolvedValue({
      data: { data: { revealContactEmails: true } },
    });
    const { result, queryClient } = setup();
    await waitFor(() => expect(result.current.disabled).toBe(false));
    act(() => result.current.setReveal(true));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(apiClient.put.mock.calls[0][1]).toEqual({
      revealContactEmails: true,
    });
    expect(
      queryClient.getQueryData(projectSettingsQueries.detail("org_1").queryKey)
    ).toMatchObject({ revealContactEmails: true });
  });

  it("toasts the error message, or the service fallback, when saving fails", async () => {
    apiClient.put.mockRejectedValueOnce(new Error("Forbidden"));
    const { result } = setup();
    await waitFor(() => expect(result.current.disabled).toBe(false));
    act(() => result.current.setReveal(true));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(result.current.reveal).toBe(false);

    apiClient.put.mockRejectedValueOnce("nope");
    act(() => result.current.setReveal(true));
    // The service wraps a non-Error rejection into an Error with its fallback.
    await waitFor(() =>
      expect(toast.error).toHaveBeenLastCalledWith(
        "Failed to update project settings"
      )
    );
  });
});
