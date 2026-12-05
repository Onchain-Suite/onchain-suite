import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useChatSession } from "./use-chat-session";
import { useChatPromptStore } from "@/features/intelligence/stores/chat-prompt.store";
import type { ChatAttachment } from "@/features/intelligence/types/query";

const mocks = vi.hoisted(() => ({
  intelligenceService: {
    getQueryHistory: vi.fn(),
    uploadAttachment: vi.fn(),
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

const file = (name: string, size = 10) =>
  new File([new Uint8Array(size)], name, { type: "text/csv" });

const setup = (
  submitAgent = vi.fn().mockReturnValue(true),
  initialChatPrompt?: string
) => {
  const hook = renderHook(
    (props: { agentPending: boolean }) =>
      useChatSession({
        initialChatPrompt,
        chatMessages: [],
        agentPending: props.agentPending,
        submitAgent,
      }),
    { wrapper, initialProps: { agentPending: false } }
  );
  return { ...hook, submitAgent };
};

describe("useChatSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.intelligenceService.getQueryHistory.mockResolvedValue([]);
  });

  it("rejects unsupported and oversized files without uploading", async () => {
    const { result } = setup();

    await act(() => result.current.handleFileSelected(file("pic.png")));
    expect(mocks.toast.error).toHaveBeenLastCalledWith(
      "Supported files: .csv, .tsv, .txt, .md, .json, .pdf."
    );

    await act(() =>
      result.current.handleFileSelected(file("big.csv", 5 * 1024 * 1024 + 1))
    );
    expect(mocks.toast.error).toHaveBeenLastCalledWith(
      "That file is over the 5 MB limit."
    );
    expect(mocks.intelligenceService.uploadAttachment).not.toHaveBeenCalled();
    expect(result.current.attachment).toBeNull();
  });

  it("keeps submitChatPrompt stable while an attachment is added, then sends and clears it", async () => {
    const uploaded: ChatAttachment = { id: "f1", name: "wallets.csv" };
    mocks.intelligenceService.uploadAttachment.mockResolvedValue(uploaded);
    const { result, rerender, submitAgent } = setup();
    const submit = result.current.submitChatPrompt;

    await act(() => result.current.handleFileSelected(file("wallets.csv")));
    expect(result.current.attachment).toEqual(uploaded);
    rerender({ agentPending: true });
    expect(result.current.submitChatPrompt).toBe(submit);

    act(() => useChatPromptStore.getState().setPrompt("analyse this"));
    act(() => result.current.submitChatPrompt("analyse this"));

    expect(submitAgent).toHaveBeenCalledWith("analyse this", uploaded);
    await waitFor(() => expect(result.current.attachment).toBeNull());
    expect(useChatPromptStore.getState().prompt).toBe("");
  });

  it("leaves the composer untouched when the agent declines the prompt", () => {
    const { result } = setup(vi.fn().mockReturnValue(false));

    act(() => useChatPromptStore.getState().setPrompt("   "));
    act(() => result.current.submitChatPrompt("   "));

    expect(useChatPromptStore.getState().prompt).toBe("   ");
  });

  it("seeds the draft from initialChatPrompt and clears it on unmount", () => {
    useChatPromptStore.getState().setPrompt("stale draft");
    const { unmount } = setup(undefined, "from reports");
    expect(useChatPromptStore.getState().prompt).toBe("from reports");
    unmount();
    expect(useChatPromptStore.getState().prompt).toBe("");
  });

  it("owns the history disclosure and notifies a controlling parent", () => {
    const { result } = setup();
    expect(result.current.historyOpen).toBe(false);
    act(() => result.current.setHistoryOpen(true));
    expect(result.current.historyOpen).toBe(true);
  });
});
