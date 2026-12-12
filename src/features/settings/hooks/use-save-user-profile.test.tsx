import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSaveUserProfile } from "./use-save-user-profile";
import { EMPTY_PROFILE_FORM } from "@/settings/constants/profile-details";
import { userProfileKeys } from "@/settings/profile.queries";

const { apiClient, toast } = vi.hoisted(() => ({
  apiClient: { put: vi.fn() },
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@/lib/api-client", () => ({ apiClient }));
vi.mock("sonner", () => ({ toast }));

const setup = (onSaved = vi.fn()) => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useSaveUserProfile({ onSaved }), { wrapper });
  return { onSaved, invalidate, ...hook };
};

describe("useSaveUserProfile", () => {
  beforeEach(() => vi.clearAllMocks());

  it("puts the payload, refreshes the profile, then reports saved", async () => {
    apiClient.put.mockResolvedValue({});
    const { result, onSaved, invalidate } = setup();
    act(() =>
      result.current.mutate({
        ...EMPTY_PROFILE_FORM,
        firstName: "Ada",
        timezone: "UTC",
      })
    );
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(apiClient.put).toHaveBeenCalledWith("/user/profile", {
      name: "Ada",
      timezone: "UTC",
      zkIntegration: false,
      zk_integration: false,
    });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: userProfileKeys.detail(),
    });
    expect(toast.success).toHaveBeenCalledWith("Profile updated successfully");
  });

  it("toasts and does not report saved when the request fails", async () => {
    apiClient.put.mockRejectedValue(new Error("500"));
    const { result, onSaved, invalidate } = setup();
    act(() => result.current.mutate(EMPTY_PROFILE_FORM));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to update profile")
    );
    expect(onSaved).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });
});
