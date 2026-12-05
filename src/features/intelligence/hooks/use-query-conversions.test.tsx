import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useQueryConversions } from "./use-query-conversions";

const mocks = vi.hoisted(() => ({
  intelligenceService: {
    saveQuery: vi.fn(),
    createSegmentFromQuery: vi.fn(),
    createSegmentFromWallets: vi.fn(),
    createCampaignFromQuery: vi.fn(),
  },
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("sonner", () => ({ toast: mocks.toast }));
vi.mock("@/features/intelligence/intelligence.service", () => ({
  intelligenceService: mocks.intelligenceService,
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
);

const setup = (queryId: string | null = "q1") => {
  const trackSuggestionInteraction = vi.fn().mockResolvedValue(undefined);
  const setActiveTab = vi.fn();
  const hook = renderHook(
    () =>
      useQueryConversions({
        queryId,
        trackSuggestionInteraction,
        setActiveTab,
      }),
    { wrapper }
  );
  return { ...hook, trackSuggestionInteraction, setActiveTab };
};

describe("useQueryConversions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("requires a name before saving a report, then saves and opens Reports", async () => {
    mocks.intelligenceService.saveQuery.mockResolvedValue({});
    const { result, setActiveTab, trackSuggestionInteraction } = setup();

    act(() => result.current.handleSaveReport());
    expect(result.current.nameDialogOpen).toBe(true);
    expect(result.current.nameDialogKind).toBe("report");

    act(() => result.current.submitNameDialog());
    expect(mocks.toast.error).toHaveBeenCalledWith("Name is required");
    expect(result.current.nameDialogOpen).toBe(true);

    act(() => result.current.setNameDialogValue("  Whales  "));
    act(() => result.current.submitNameDialog());

    expect(result.current.nameDialogOpen).toBe(false);
    await waitFor(() => expect(setActiveTab).toHaveBeenCalledWith("reports"));
    expect(mocks.intelligenceService.saveQuery).toHaveBeenCalledWith("q1", {
      name: "Whales",
    });
    expect(trackSuggestionInteraction).toHaveBeenCalledWith({
      saved: true,
      metadata: { destination: "report" },
    });
  });

  it("builds a segment from wallets when there is no stored query", async () => {
    mocks.intelligenceService.createSegmentFromWallets.mockResolvedValue({
      segmentId: "s1",
      profileCount: 2,
    });
    const { result } = setup(null);

    act(() => result.current.setSegmentWallets(["0xabc", "0xdef"]));
    act(() => result.current.handleCreateSegment());
    act(() => result.current.setNameDialogValue("Holders"));
    act(() => result.current.submitNameDialog());

    await waitFor(() =>
      expect(result.current.segmentResult).toEqual({
        segmentId: "s1",
        profileCount: 2,
        contactsCreated: undefined,
      })
    );
    expect(
      mocks.intelligenceService.createSegmentFromWallets
    ).toHaveBeenCalledWith({
      wallets: ["0xabc", "0xdef"],
      name: "Holders",
    });
  });

  it("sends a campaign without requiring a name", async () => {
    mocks.intelligenceService.createCampaignFromQuery.mockReturnValue(
      new Promise(() => undefined)
    );
    const { result } = setup();

    act(() => result.current.handleCreateCampaign());
    act(() => result.current.submitNameDialog());

    expect(result.current.nameDialogOpen).toBe(false);
    await waitFor(() =>
      expect(
        mocks.intelligenceService.createCampaignFromQuery
      ).toHaveBeenCalledWith({ queryId: "q1", subject: "" })
    );
  });
});
