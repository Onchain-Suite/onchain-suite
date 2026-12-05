import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAgentRun } from "./use-agent-run";
import type { QueryScope } from "@/features/intelligence/types/query";
import { StreamIdleTimeoutError } from "@/features/intelligence/utils/stream-idle-timeout";

const mocks = vi.hoisted(() => ({
  intelligenceService: {
    streamAgentQuery: vi.fn(),
    queryAgent: vi.fn(),
  },
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("sonner", () => ({ toast: mocks.toast }));
vi.mock("@/features/intelligence/intelligence.service", () => ({
  intelligenceService: mocks.intelligenceService,
}));

const scope: QueryScope = {
  chains: ["eth-mainnet"],
  primaryChain: "eth-mainnet",
  sector: "general",
};

interface StreamEvent {
  type?: string;
  data?: unknown;
}
interface StreamOptions {
  signal?: AbortSignal;
  onEvent?: (event: StreamEvent) => void;
}

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={
      new QueryClient({
        defaultOptions: { mutations: { retry: false } },
      })
    }
  >
    {children}
  </QueryClientProvider>
);

const setup = () => {
  const onQueryResolved = vi.fn();
  const hook = renderHook(
    (props: { scope: QueryScope }) =>
      useAgentRun({ scope: props.scope, onQueryResolved }),
    { wrapper, initialProps: { scope } }
  );
  return { ...hook, onQueryResolved };
};

describe("useAgentRun", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("keeps submit, stop and resetRun identities stable across rerenders and pending changes", async () => {
    let release: () => void = () => undefined;
    mocks.intelligenceService.streamAgentQuery.mockImplementation(
      () => new Promise<void>((resolve) => (release = resolve))
    );
    mocks.intelligenceService.queryAgent.mockResolvedValue({
      status: "answered",
      answer: "done",
    });
    const { result, rerender } = setup();
    const { submit, stop, resetRun } = result.current;

    rerender({ scope: { ...scope, chains: ["base-mainnet"] } });
    expect(result.current.submit).toBe(submit);

    act(() => {
      result.current.submit("hello");
    });
    await waitFor(() => expect(result.current.isPending).toBe(true));
    expect(result.current.submit).toBe(submit);
    expect(result.current.stop).toBe(stop);
    expect(result.current.resetRun).toBe(resetRun);

    act(() => release());
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(result.current.submit).toBe(submit);
  });

  it("ignores an empty prompt without an attachment and sends an attachment-only turn", async () => {
    mocks.intelligenceService.streamAgentQuery.mockResolvedValue(undefined);
    mocks.intelligenceService.queryAgent.mockResolvedValue({
      status: "answered",
      answer: "ok",
    });
    const { result } = setup();

    expect(result.current.submit("   ")).toBe(false);
    expect(result.current.chatMessages).toHaveLength(0);

    act(() => {
      expect(result.current.submit("", { id: "f1", name: "wallets.csv" })).toBe(
        true
      );
    });
    expect(result.current.chatMessages[0]).toMatchObject({
      role: "user",
      content: "Take a look at wallets.csv.",
      attachmentName: "wallets.csv",
    });
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(
      mocks.intelligenceService.streamAgentQuery.mock.calls[0][0]
    ).toMatchObject({
      attachmentFileId: "f1",
    });
  });

  it("accumulates streamed tokens, then clears them on settle and commits the answer", async () => {
    let finish: () => void = () => undefined;
    mocks.intelligenceService.streamAgentQuery.mockImplementation(
      (_body: unknown, options?: StreamOptions) =>
        new Promise<void>((resolve) => {
          options?.onEvent?.({ type: "answer_token", data: { token: "Top " } });
          options?.onEvent?.({
            type: "answer_token",
            data: { token: "holders" },
          });
          options?.onEvent?.({
            type: "final",
            data: { status: "answered", answer: "Top holders", queryId: "q1" },
          });
          finish = resolve;
        })
    );
    const { result, onQueryResolved } = setup();

    act(() => {
      result.current.submit("who holds it?");
    });
    await waitFor(() =>
      expect(result.current.streamingAnswer).toBe("Top holders")
    );

    act(() => finish());
    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(result.current.streamingAnswer).toBe("");
    expect(mocks.intelligenceService.queryAgent).not.toHaveBeenCalled();
    expect(result.current.chatMessages.at(-1)).toMatchObject({
      role: "assistant",
      kind: "answer",
      content: "Top holders",
      queryId: "q1",
    });
    expect(onQueryResolved).toHaveBeenCalledWith("q1");
  });

  it("falls back to one blocking call when the stream yields no final response", async () => {
    mocks.intelligenceService.streamAgentQuery.mockResolvedValue(undefined);
    mocks.intelligenceService.queryAgent.mockResolvedValue({
      status: "answered",
      answer: "fallback answer",
    });
    const { result, onQueryResolved } = setup();

    act(() => {
      result.current.submit("question");
    });
    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(mocks.intelligenceService.queryAgent).toHaveBeenCalledTimes(1);
    expect(result.current.streamFallbackUsed).toBe(true);
    expect(result.current.chatMessages.at(-1)?.content).toBe("fallback answer");
    expect(onQueryResolved).toHaveBeenCalledWith(null);
  });

  it("stop() aborts the stream and exits quietly", async () => {
    let streamSignal: AbortSignal | undefined;
    mocks.intelligenceService.streamAgentQuery.mockImplementation(
      (_body: unknown, options?: StreamOptions) =>
        new Promise<void>((_resolve, reject) => {
          streamSignal = options?.signal;
          options?.signal?.addEventListener("abort", () => {
            const error = new Error("aborted");
            error.name = "AbortError";
            reject(error);
          });
        })
    );
    mocks.intelligenceService.queryAgent.mockImplementation(
      (_body: unknown, _x: unknown, options?: { signal?: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          options?.signal?.addEventListener("abort", () => {
            const error = new Error("aborted");
            error.name = "AbortError";
            reject(error);
          });
          if (options?.signal?.aborted) reject(new Error("aborted"));
        })
    );
    const { result } = setup();

    act(() => {
      result.current.submit("long question");
    });
    await waitFor(() => expect(streamSignal).toBeDefined());

    act(() => result.current.stop());
    expect(streamSignal?.aborted).toBe(true);

    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(mocks.toast.error).not.toHaveBeenCalled();
    expect(result.current.reasoningTimeline.at(-1)?.label).toBe("Stopped");
    // Only the user's message: a stopped run commits no assistant message.
    expect(result.current.chatMessages).toHaveLength(1);
  });

  it("commits an error message and toasts when the run fails", async () => {
    mocks.intelligenceService.streamAgentQuery.mockResolvedValue(undefined);
    mocks.intelligenceService.queryAgent.mockRejectedValue(new Error("boom"));
    const { result } = setup();

    act(() => {
      result.current.submit("question");
    });
    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(result.current.chatMessages.at(-1)).toMatchObject({
      role: "assistant",
      kind: "error",
    });
    expect(mocks.toast.error).toHaveBeenCalled();
  });

  it("reports an idle-timeout stream failure through the error path without a second run", async () => {
    mocks.intelligenceService.streamAgentQuery.mockRejectedValue(
      new StreamIdleTimeoutError(60_000)
    );
    const { result } = setup();

    act(() => {
      result.current.submit("question");
    });
    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(mocks.intelligenceService.queryAgent).not.toHaveBeenCalled();
    expect(mocks.toast.error).toHaveBeenCalled();
    expect(result.current.chatMessages.at(-1)).toMatchObject({
      role: "assistant",
      kind: "error",
      errorReport: { message: expect.stringContaining("went quiet") },
    });
  });
});
