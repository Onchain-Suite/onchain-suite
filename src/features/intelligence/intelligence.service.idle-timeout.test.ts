import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AGENT_STREAM_IDLE_TIMEOUT_MS } from "./constants/query";
import { intelligenceService } from "./intelligence.service";
import { isStreamIdleTimeoutError } from "./utils/stream-idle-timeout";

const mocks = vi.hoisted(() => ({ fetch: vi.fn() }));

vi.mock("@/lib/api-client", () => ({ apiClient: { request: vi.fn() } }));
vi.mock("@/lib/utils", async () => ({
  ...(await vi.importActual("@/lib/utils")),
  getSelectedOrganizationId: () => "org_test_123",
}));
vi.stubGlobal("fetch", mocks.fetch);

const encoder = new TextEncoder();

/** A response whose body yields queued chunks, then hangs until aborted. */
const hangingStream = (signal: AbortSignal | undefined) => {
  const queue: Uint8Array[] = [];
  const waiter: { wake?: () => void } = {};
  const waitForChunk = () =>
    new Promise<void>((resolve, reject) => {
      waiter.wake = resolve;
      signal?.addEventListener("abort", () =>
        reject(new DOMException("aborted", "AbortError"))
      );
    });
  return {
    push: (text: string) => {
      queue.push(encoder.encode(text));
      waiter.wake?.();
    },
    response: {
      ok: true,
      status: 200,
      text: async () => "",
      body: {
        getReader: () => ({
          read: async (): Promise<ReadableStreamReadResult<Uint8Array>> => {
            while (queue.length === 0) {
              await waitForChunk();
            }
            return { done: false, value: queue.shift() as Uint8Array };
          },
        }),
      },
    },
  };
};

describe("streamAgentQuery idle timeout", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.fetch.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  const start = (signal?: AbortSignal) => {
    let stream: ReturnType<typeof hangingStream> | undefined;
    mocks.fetch.mockImplementation(async (_url: string, init: RequestInit) => {
      stream = hangingStream(init.signal ?? undefined);
      return stream.response;
    });
    const events: unknown[] = [];
    const result = intelligenceService
      .streamAgentQuery(
        { prompt: "hi" },
        { signal, onEvent: (e) => events.push(e) }
      )
      .then(
        () => "resolved" as const,
        (e: unknown) => e
      );
    return { events, result, push: (t: string) => stream?.push(t) };
  };

  it("keeps a stream alive while events arrive", async () => {
    const { events, result, push } = start();
    await vi.advanceTimersByTimeAsync(0);
    for (let i = 0; i < 4; i += 1) {
      await vi.advanceTimersByTimeAsync(AGENT_STREAM_IDLE_TIMEOUT_MS - 1_000);
      push(`event: step\ndata: {"type":"step","n":${i}}\n\n`);
      await vi.advanceTimersByTimeAsync(0);
    }
    expect(events).toHaveLength(4);
    // Now go silent: the next full window aborts it.
    await vi.advanceTimersByTimeAsync(AGENT_STREAM_IDLE_TIMEOUT_MS);
    expect(isStreamIdleTimeoutError(await result)).toBe(true);
  });

  it("aborts after 60s of silence with a timeout error", async () => {
    const { result } = start();
    await vi.advanceTimersByTimeAsync(AGENT_STREAM_IDLE_TIMEOUT_MS);
    expect(isStreamIdleTimeoutError(await result)).toBe(true);
  });

  it("a user stop is an AbortError and not reported as a timeout", async () => {
    const user = new AbortController();
    const { result } = start(user.signal);
    await vi.advanceTimersByTimeAsync(1_000);
    user.abort();
    const error = await result;
    expect(isStreamIdleTimeoutError(error)).toBe(false);
    expect((error as Error).name).toBe("AbortError");
    expect(vi.getTimerCount()).toBe(0);
  });
});
