import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  isStreamIdleTimeoutError,
  runWithStreamIdleTimeout,
  StreamIdleTimeoutError,
} from "./stream-idle-timeout";

const abortError = () => new DOMException("aborted", "AbortError");

/** A run that stays pending until its signal aborts, like a silent stream. */
const hangUntilAborted = ({ signal }: { signal: AbortSignal }) =>
  new Promise<never>((_, reject) => {
    signal.addEventListener("abort", () => reject(abortError()));
  });

describe("runWithStreamIdleTimeout", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("aborts after the idle window and surfaces a timeout error", async () => {
    const result = runWithStreamIdleTimeout(
      { timeoutMs: 60_000 },
      hangUntilAborted
    );
    const assertion = expect(result).rejects.toBeInstanceOf(
      StreamIdleTimeoutError
    );
    await vi.advanceTimersByTimeAsync(60_000);
    await assertion;
  });

  it("stays alive while events keep arriving", async () => {
    let finish: (value: string) => void = () => undefined;
    const ref: { touch: () => void } = { touch: () => undefined };
    const result = runWithStreamIdleTimeout({ timeoutMs: 60_000 }, (ctx) => {
      ref.touch = ctx.touch;
      return new Promise<string>((resolve) => {
        finish = resolve;
      });
    });

    for (let i = 0; i < 5; i += 1) {
      await vi.advanceTimersByTimeAsync(50_000);
      ref.touch();
    }
    finish("done");
    await expect(result).resolves.toBe("done");
  });

  it("a user stop is an AbortError, not a timeout", async () => {
    const user = new AbortController();
    const result = runWithStreamIdleTimeout(
      { timeoutMs: 60_000, signal: user.signal },
      hangUntilAborted
    );
    const assertion = result.catch((e: unknown) => e);
    user.abort();
    const error = await assertion;
    expect(isStreamIdleTimeoutError(error)).toBe(false);
    expect((error as Error).name).toBe("AbortError");
    // The timer was cleared, so nothing fires later.
    expect(vi.getTimerCount()).toBe(0);
  });

  it("clears the timer when the run settles", async () => {
    await runWithStreamIdleTimeout({ timeoutMs: 60_000 }, async () => "ok");
    expect(vi.getTimerCount()).toBe(0);
  });
});
