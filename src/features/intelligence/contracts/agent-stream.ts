/**
 * Contracts of the agent SSE stream and the per-call options of the agent
 * requests. Types only - no runtime code.
 */

export interface IntelligenceAgentStreamEvent {
  type?: string;
  data?: unknown;
}

export type IntelligenceAgentStreamTransport = "get" | "post";

/** Org override and cancellation for a single call. */
export interface IntelligenceRequestOptions {
  orgId?: string;
  signal?: AbortSignal;
}

/** Cancellation and a hard ceiling for the agent query/plan calls. */
export interface IntelligenceAgentCallOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

/** Options every agent stream transport accepts. */
export interface IntelligenceStreamOptionsBase extends IntelligenceRequestOptions {
  onEvent?: (event: IntelligenceAgentStreamEvent) => void;
}

/** Options of the fetch-based stream, which can use either transport. */
export interface IntelligenceFetchStreamOptions extends IntelligenceStreamOptionsBase {
  transport?: IntelligenceAgentStreamTransport;
}

/** Options of `streamAgentQuery`, which picks a transport itself. */
export interface IntelligenceStreamOptions extends IntelligenceStreamOptionsBase {
  transport?: "auto" | IntelligenceAgentStreamTransport;
  preferNativeEventSource?: boolean;
  /** Abort when no event arrives for this long. Defaults to 60s. */
  idleTimeoutMs?: number;
}
