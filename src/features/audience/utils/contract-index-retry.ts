import type { ContractIndexAction, ContractIndexView } from "../contracts";

/**
 * Stop, resume, retry and the automatic-retry state of a contract index, as
 * pure functions of the view the backend returns. The policy itself is the
 * backend's (onchain-backend retry/retry-policy.ts): transient provider
 * errors back off without counting, six fatal errors in a row schedule an
 * automatic retry 5 then 30 minutes later, and the third attempt failing
 * marks the index failed.
 */

/** The backend's event-cap marker; a retry would stop again at once. */
const EVENT_CAP_REACHED = "EVENT_CAP_REACHED";

export type IndexRetryState =
  /** An automatic retry is scheduled: the index waits until `at`. */
  | { kind: "scheduled"; attempt: number; maxAttempts: number; at: Date }
  /** An automatic retry is running (attempt 2 or 3), not yet through. */
  | { kind: "retrying"; attempt: number; maxAttempts: number }
  /**
   * Backing off from a transient provider error until `at`. Never fails the
   * index, so it is said quietly, not as an alert.
   */
  | { kind: "backoff"; at: Date; message: string }
  /** Failed after every attempt. */
  | { kind: "failed"; message: string; retryable: boolean }
  | null;

const futureDate = (iso: string | null, now: number): Date | null => {
  if (!iso) return null;
  const at = Date.parse(iso);
  return Number.isFinite(at) && at > now ? new Date(at) : null;
};

export const isEventCapped = (index: ContractIndexView) =>
  index.error?.startsWith(EVENT_CAP_REACHED) ?? false;

/** What to tell the customer about retries, or null when there is nothing to. */
export function indexRetryState(
  index: ContractIndexView,
  now: number = Date.now()
): IndexRetryState {
  if (index.phase === "failed") {
    return {
      kind: "failed",
      message:
        index.lastError ??
        index.error ??
        "Indexing stopped after repeated errors.",
      retryable: !isEventCapped(index),
    };
  }
  if (index.phase === "stopped") return null;
  const at = futureDate(index.nextRetryAt, now);
  if (at) {
    return {
      kind: "scheduled",
      attempt: index.attempt,
      maxAttempts: index.maxAttempts,
      at,
    };
  }
  const backoff = futureDate(index.backoffUntil, now);
  if (backoff) {
    return {
      kind: "backoff",
      at: backoff,
      message: index.lastError ?? "The chain data provider is busy.",
    };
  }
  if (index.retryCount > 0) {
    return {
      kind: "retrying",
      attempt: index.attempt,
      maxAttempts: index.maxAttempts,
    };
  }
  return null;
}

const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});
const dateTimeFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** "3:05 PM" today, "Dec 10, 3:05 PM" on another day. */
export function formatRetryTime(at: Date, now: number = Date.now()): string {
  const sameDay = new Date(now).toDateString() === at.toDateString();
  return (sameDay ? timeFormat : dateTimeFormat).format(at);
}

/** The one line the UI shows for a scheduled or running retry. */
export function retryStateLabel(
  state: IndexRetryState,
  now: number = Date.now()
): string | null {
  if (!state) return null;
  if (state.kind === "scheduled") {
    return `Retrying (attempt ${state.attempt} of ${state.maxAttempts}) at ${formatRetryTime(state.at, now)}`;
  }
  if (state.kind === "retrying") {
    return `Retrying (attempt ${state.attempt} of ${state.maxAttempts})`;
  }
  if (state.kind === "backoff") {
    return `${state.message} Resuming at ${formatRetryTime(state.at, now)}.`;
  }
  return null;
}

/** Actions a person can take on an index right now. */
export function availableIndexActions(
  index: ContractIndexView
): ContractIndexAction[] {
  switch (index.phase) {
    case "pending":
    case "backfilling":
    case "live":
      return ["stop"];
    case "stopped":
      return ["resume"];
    case "failed":
      return isEventCapped(index) ? [] : ["retry"];
    default:
      return [];
  }
}

const resetRetry = (index: ContractIndexView): ContractIndexView => ({
  ...index,
  attempt: 1,
  retryCount: 0,
  nextRetryAt: null,
  backoffUntil: null,
  lastError: null,
});

/**
 * What the server will answer, applied before it does (optimistic update).
 * Mirrors onchain-backend lifecycle: stop keeps everything but the pending
 * retry; resume and retry clear the failure state and resume from the
 * cursor, so an index that never read a block comes back pending.
 */
export function applyIndexAction(
  index: ContractIndexView,
  action: ContractIndexAction
): ContractIndexView {
  const restarted: ContractIndexView["phase"] =
    index.scannedTo === null ? "pending" : "backfilling";
  switch (action) {
    case "stop":
      return {
        ...index,
        phase: "stopped",
        nextRetryAt: null,
        backoffUntil: null,
      };
    case "resume":
      return { ...resetRetry(index), phase: restarted, error: null };
    case "retry":
      return index.phase === "failed"
        ? { ...resetRetry(index), phase: restarted, error: null }
        : resetRetry(index);
    default:
      return index;
  }
}

/** Replace one index in a cached list; the same list when it is not there. */
export function replaceIndex(
  list: ContractIndexView[] | undefined,
  id: string,
  update: (index: ContractIndexView) => ContractIndexView
): ContractIndexView[] | undefined {
  if (!list?.some((index) => index.id === id)) return list;
  return list.map((index) => (index.id === id ? update(index) : index));
}

const VERB: Record<ContractIndexAction, string> = {
  stop: "stop",
  resume: "resume",
  retry: "retry",
};

/** Messages for a failed stop, resume or retry, by the backend's code. */
export function indexActionErrorMessage(
  error: unknown,
  action: ContractIndexAction
): string {
  const e = error as (Error & { code?: string }) | null;
  switch (e?.code) {
    case "ALREADY_INDEXED":
      return "This contract was added again since. That index is the one running.";
    case "EVENT_CAP_REACHED":
      return "This index reached its event limit, so a retry would stop again at once.";
    case "INDEX_STOPPED":
      return "This index is stopped. Resume it instead.";
    case "INDEX_NOT_STOPPED":
      return "This index is not stopped.";
    case "INDEX_BUSY":
      return "This index is busy writing. Try again in a moment.";
    default:
      break;
  }
  if (e?.name === "CanceledError" || /timeout/i.test(e?.message ?? "")) {
    return `The ${VERB[action]} took too long. Try again.`;
  }
  const message = e?.message?.trim();
  return message === undefined || message === ""
    ? `Could not ${VERB[action]} this index.`
    : message;
}
