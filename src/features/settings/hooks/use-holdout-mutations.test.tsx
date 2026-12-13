import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useHoldoutMutations } from "./use-holdout-mutations";
import { campaignKeys } from "@/campaigns";
import {
  type HoldoutPolicy,
  holdoutQueries,
  holdoutService,
} from "@/settings/holdout.service";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const update = vi.spyOn(holdoutService, "updateSettings");

const policy: HoldoutPolicy = {
  campaignPct: 0,
  globalPct: 0,
  globalEnabled: false,
  rotatedAt: "",
  singleCampaignFloor: 1000,
};

function setup() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const setData = vi.spyOn(client, "setQueryData");
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return {
    ...renderHook(() => useHoldoutMutations(), { wrapper }),
    setData,
    invalidate,
  };
}

beforeEach(() => vi.clearAllMocks());

describe("useHoldoutMutations", () => {
  it("saves the draft as numbers, keeping a typed 0, then caches and refreshes campaigns", async () => {
    update.mockResolvedValue(policy);
    const { result, setData, invalidate } = setup();

    act(() =>
      result.current.save({
        campaignPct: "0",
        globalPct: "0",
        globalEnabled: false,
      })
    );

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Holdout policy saved.")
    );
    expect(update).toHaveBeenCalledWith({
      campaignPct: 0,
      globalPct: 0,
      globalEnabled: false,
    });
    expect(setData).toHaveBeenCalledWith(
      holdoutQueries.settings().queryKey,
      policy
    );
    expect(invalidate).toHaveBeenCalledWith({ queryKey: campaignKeys.all });
  });

  it("rotates the seed and says so", async () => {
    update.mockResolvedValue(policy);
    const { result } = setup();

    act(() => result.current.rotate());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Holdout seed rotated - the global control reshuffles."
      )
    );
    expect(update).toHaveBeenCalledWith({ rotateSeed: true });
  });

  it("toasts an Error's message and writes nothing when saving fails", async () => {
    update.mockRejectedValue(new Error("Forbidden"));
    const { result, setData, invalidate } = setup();

    act(() =>
      result.current.save({
        campaignPct: "5",
        globalPct: "5",
        globalEnabled: true,
      })
    );

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Forbidden"));
    expect(toast.success).not.toHaveBeenCalled();
    expect(setData).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it("falls back to a generic message for a non-Error failure", async () => {
    update.mockRejectedValue("nope");
    const { result } = setup();

    act(() => result.current.rotate());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Couldn't rotate the seed.")
    );

    act(() =>
      result.current.save({
        campaignPct: "5",
        globalPct: "5",
        globalEnabled: true,
      })
    );
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't save the holdout policy."
      )
    );
  });

  it("reports saving and rotating while in flight", async () => {
    update.mockReturnValue(new Promise(() => undefined));
    const { result } = setup();

    act(() => result.current.rotate());

    await waitFor(() => expect(result.current.rotating).toBe(true));
    expect(result.current.saving).toBe(false);
  });
});
