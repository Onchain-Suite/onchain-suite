import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useHoldoutPolicy } from "./use-holdout-policy";
import { type HoldoutPolicy, holdoutService } from "@/settings/holdout.service";

const role = vi.hoisted(() => ({ value: "OWNER" as string | null }));
vi.mock("@/hooks/client/use-my-org-role", () => ({
  useMyOrgRole: () => ({ role: role.value, loading: false }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const getSettings = vi.spyOn(holdoutService, "getSettings");
const update = vi.spyOn(holdoutService, "updateSettings");

const policy = (over: Partial<HoldoutPolicy> = {}): HoldoutPolicy => ({
  campaignPct: 10,
  globalPct: 5,
  globalEnabled: false,
  rotatedAt: "2026-01-05T00:00:00.000Z",
  singleCampaignFloor: 1000,
  ...over,
});

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useHoldoutPolicy(), { wrapper });
}

beforeEach(() => {
  vi.clearAllMocks();
  role.value = "OWNER";
  getSettings.mockResolvedValue(policy());
});

describe("useHoldoutPolicy", () => {
  it("is pending, with an empty clean draft, until the policy lands", async () => {
    const { result } = setup();
    expect(result.current.isPending).toBe(true);
    expect(result.current.draft.campaignPct).toBe("");
    expect(result.current.isDirty).toBe(false);
    await waitFor(() => expect(result.current.policy).toBeDefined());
  });

  it("seeds the draft from the policy and starts clean", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.policy).toBeDefined());
    expect(result.current.draft).toEqual({
      campaignPct: "10",
      globalPct: "5",
      globalEnabled: false,
    });
    expect(result.current.isDirty).toBe(false);
  });

  it("keeps a real 0 as 0 and valid", async () => {
    getSettings.mockResolvedValue(policy({ campaignPct: 0 }));
    const { result } = setup();
    await waitFor(() => expect(result.current.policy).toBeDefined());
    expect(result.current.draft.campaignPct).toBe("0");
    expect(result.current.campaignValid).toBe(true);
  });

  it("turns dirty on an edit, and invalid on an out-of-range value", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.policy).toBeDefined());

    act(() => result.current.setCampaignPct("101"));
    expect(result.current.isDirty).toBe(true);
    expect(result.current.campaignValid).toBe(false);
    expect(result.current.globalValid).toBe(true);

    act(() => result.current.setGlobalEnabled(true));
    expect(result.current.draft.globalEnabled).toBe(true);
    act(() => result.current.setGlobalPct("abc"));
    expect(result.current.globalValid).toBe(false);
  });

  it("saves the current draft", async () => {
    update.mockResolvedValue(policy({ campaignPct: 20 }));
    const { result } = setup();
    await waitFor(() => expect(result.current.policy).toBeDefined());

    act(() => result.current.setCampaignPct("20"));
    act(() => result.current.save());

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith({
        campaignPct: 20,
        globalPct: 5,
        globalEnabled: false,
      })
    );
  });

  // Changed on purpose (was: "re-seeds the draft when a saved policy lands",
  // which expected the unsaved "40" to be replaced by "10"): an unsaved edit
  // survives a new policy; only untouched fields follow it.
  it("keeps an unsaved edit and follows the policy for untouched fields", async () => {
    update.mockResolvedValue(
      policy({ globalPct: 9, rotatedAt: "2026-02-01T00:00:00.000Z" })
    );
    const { result } = setup();
    await waitFor(() => expect(result.current.policy).toBeDefined());

    act(() => result.current.setCampaignPct("40"));
    act(() => result.current.rotate());

    await waitFor(() => expect(result.current.draft.globalPct).toBe("9"));
    expect(result.current.draft.campaignPct).toBe("40");
  });

  it("treats a blank percentage as invalid, not as 0", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.policy).toBeDefined());

    act(() => result.current.setCampaignPct(""));

    expect(result.current.campaignValid).toBe(false);
  });

  it.each([
    ["OWNER", true],
    ["ADMIN", true],
    ["EDITOR", false],
    ["VIEWER", false],
    [null, false],
  ])("canEdit for role %j is %j", async (value, expected) => {
    role.value = value;
    const { result } = setup();
    await waitFor(() => expect(result.current.policy).toBeDefined());
    expect(result.current.canEdit).toBe(expected);
  });

  it("reports an error, no policy and a working refetch when the read fails", async () => {
    getSettings.mockRejectedValue(new Error("down"));
    const { result } = setup();

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.policy).toBeUndefined();
    expect(result.current.isDirty).toBe(false);

    getSettings.mockResolvedValue(policy());
    act(() => {
      result.current.refetch();
    });
    await waitFor(() => expect(result.current.policy).toBeDefined());
  });
});
