import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode, SyntheticEvent } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useProfileDetails } from "./use-profile-details";
import type { UserProfileData } from "@/settings/types/user-profile";

const { apiClient, profile, timezones, toast } = vi.hoisted(() => ({
  apiClient: { put: vi.fn() },
  profile: vi.fn(),
  timezones: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@/lib/api-client", () => ({ apiClient }));
vi.mock("@/hooks/client/use-timezones", () => ({ useTimezones: timezones }));
vi.mock("@/settings/hooks/use-user-profile", () => ({
  useUserProfile: profile,
}));
vi.mock("sonner", () => ({ toast }));

const data = (over: Partial<UserProfileData> = {}): UserProfileData => ({
  rawProfile: {},
  fullName: "Ada Lovelace",
  email: "ada@example.com",
  firstName: "Ada",
  lastName: "Lovelace",
  timezone: "Europe/Paris",
  twoFactorEnabled: false,
  preferences: [
    { id: "tips", label: "Tips", value: true, payloadKey: "tipsEmails" },
    { id: "zkIntegration", label: "ZK", value: false },
  ],
  ...over,
});

const loaded = (d: UserProfileData) => ({
  data: d,
  isPending: false,
  isError: false,
  refetch: vi.fn(),
});

const setup = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useProfileDetails(), { wrapper });
};

const submitEvent = () =>
  ({ preventDefault: vi.fn() }) as unknown as SyntheticEvent<HTMLFormElement>;

describe("useProfileDetails", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    timezones.mockReturnValue({ items: [], loading: false });
    profile.mockReturnValue(loaded(data()));
  });

  it("is loading with an empty form before the profile arrives", () => {
    profile.mockReturnValue({
      ...loaded(data()),
      data: undefined,
      isPending: true,
    });
    const { result } = setup();
    expect(result.current.view).toBe("loading");
    expect(result.current.values.email).toBe("");
  });

  it("shows the error view and retries through the query", () => {
    const refetch = vi.fn();
    profile.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      refetch,
    });
    const { result } = setup();
    expect(result.current.view).toBe("error");
    act(() => result.current.retry());
    expect(refetch).toHaveBeenCalled();
  });

  it("starts from the profile with the ZK preference split out", () => {
    const { result } = setup();
    expect(result.current.view).toBe("summary");
    expect(result.current.saved).toMatchObject({
      firstName: "Ada",
      zkIntegration: false,
    });
    expect(result.current.saved.preferences.map((p) => p.id)).toEqual(["tips"]);
  });

  it("edits a draft without touching the saved values, and cancel drops it", () => {
    const { result } = setup();
    act(() => result.current.startEditing());
    expect(result.current.view).toBe("editing");
    act(() => result.current.setName("firstName", "Grace"));
    act(() => result.current.setTimezone("UTC"));
    act(() => result.current.setZkIntegration(true));
    act(() => result.current.setPreference("tips", false));
    expect(result.current.values).toMatchObject({
      firstName: "Grace",
      timezone: "UTC",
      zkIntegration: true,
    });
    expect(result.current.values.preferences[0].value).toBe(false);
    expect(result.current.saved.firstName).toBe("Ada");

    act(() => result.current.cancel());
    expect(result.current.view).toBe("summary");
    expect(result.current.values.firstName).toBe("Ada");
  });

  it("starts the form over when a new profile arrives mid-edit", () => {
    const { result, rerender } = setup();
    act(() => result.current.startEditing());
    act(() => result.current.setName("firstName", "Grace"));
    profile.mockReturnValue(loaded(data({ firstName: "Augusta" })));
    rerender();
    expect(result.current.view).toBe("editing");
    expect(result.current.values.firstName).toBe("Augusta");
  });

  it("saves the draft, prevents the native submit and leaves the editor", async () => {
    apiClient.put.mockResolvedValue({});
    const { result } = setup();
    act(() => result.current.startEditing());
    act(() => result.current.setName("lastName", "King"));
    const event = submitEvent();
    act(() => result.current.submit(event));
    expect(event.preventDefault).toHaveBeenCalled();
    await waitFor(() => expect(result.current.view).toBe("summary"));
    expect(apiClient.put).toHaveBeenCalledWith(
      "/user/profile",
      expect.objectContaining({ name: "Ada King", timezone: "Europe/Paris" })
    );
  });

  it("stays in the editor with the draft when saving fails", async () => {
    apiClient.put.mockRejectedValue(new Error("500"));
    const { result } = setup();
    act(() => result.current.startEditing());
    act(() => result.current.setName("firstName", "Grace"));
    act(() => result.current.submit(submitEvent()));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to update profile")
    );
    expect(result.current.view).toBe("editing");
    expect(result.current.values.firstName).toBe("Grace");
    expect(result.current.saving).toBe(false);
  });
});
