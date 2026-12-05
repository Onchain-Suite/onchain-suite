/**
 * Pure decision for the bounded SQL status poll. The poll has timed out once
 * the last time we heard from the status endpoint (a success OR an error) is at
 * least `timeoutMs` after the poll started, and the run is not terminal.
 *
 * Both `refetchInterval` (stop polling) and the render (show the timeout state)
 * call this with the same inputs, so they always agree and neither needs to
 * set state from inside a React Query callback.
 */
export interface SqlPollInput {
  status: string | undefined;
  /** When this poll began (ms epoch), or null when there is no run. */
  startedAt: number | null;
  /** Latest of the query's dataUpdatedAt / errorUpdatedAt (0 when never). */
  lastObservedAt: number;
  timeoutMs: number;
}

export const isSqlStatusTerminal = (status: string | undefined) =>
  status === "completed" || status === "failed";

export const isSqlPollTimedOut = ({
  status,
  startedAt,
  lastObservedAt,
  timeoutMs,
}: SqlPollInput): boolean => {
  if (isSqlStatusTerminal(status) || startedAt === null) return false;
  return lastObservedAt - startedAt >= timeoutMs;
};
