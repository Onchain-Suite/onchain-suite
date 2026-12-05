/**
 * Idle timeout for long-lived agent streams (CLAUDE.md rule 4: every async op
 * is bounded). The timer starts immediately and restarts on every stream event;
 * if it ever fires, the run's signal is aborted and the caller sees a
 * `StreamIdleTimeoutError`, which is distinguishable from a user Stop (an
 * `AbortError`). Pure and framework-free so it can be tested with fake timers.
 */

export class StreamIdleTimeoutError extends Error {
  readonly timeoutMs: number;

  constructor(timeoutMs: number) {
    super(
      `The on-chain agent went quiet for ${Math.round(timeoutMs / 1000)}s and the run was stopped.`
    );
    this.name = "StreamIdleTimeoutError";
    this.timeoutMs = timeoutMs;
  }
}

export const isStreamIdleTimeoutError = (
  error: unknown
): error is StreamIdleTimeoutError =>
  error instanceof Error && error.name === "StreamIdleTimeoutError";

export interface IdleTimeoutContext {
  /** Aborts when the caller's signal aborts OR the idle timer fires. */
  signal: AbortSignal;
  /** Call on every stream event to restart the idle timer. */
  touch: () => void;
}

export interface IdleTimeoutOptions {
  signal?: AbortSignal;
  timeoutMs: number;
}

export async function runWithStreamIdleTimeout<T>(
  { signal, timeoutMs }: IdleTimeoutOptions,
  run: (context: IdleTimeoutContext) => Promise<T>
): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const forwardAbort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  else signal?.addEventListener("abort", forwardAbort, { once: true });

  const arm = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
  };
  arm();

  try {
    return await run({ signal: controller.signal, touch: arm });
  } catch (error) {
    if (timedOut) throw new StreamIdleTimeoutError(timeoutMs);
    throw error;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    signal?.removeEventListener("abort", forwardAbort);
  }
}
