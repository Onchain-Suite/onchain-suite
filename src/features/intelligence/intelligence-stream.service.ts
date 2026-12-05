import { AGENT_STREAM_IDLE_TIMEOUT_MS } from "./constants/query";
import type {
  IntelligenceAgentQueryBody,
  IntelligenceAgentStreamEvent,
  IntelligenceAgentStreamTransport,
  IntelligenceFetchStreamOptions,
  IntelligenceStreamOptions,
  IntelligenceStreamOptionsBase,
} from "./contracts";
import { pickOrgId } from "./intelligence-http";
import {
  AGENT_STREAM_EVENT_TYPES,
  buildAgentStreamSearchParams,
  createAbortError,
  toStreamEvent,
} from "./utils/agent-stream";
import { runWithStreamIdleTimeout } from "./utils/stream-idle-timeout";

/** Intelligence API family: agent SSE stream (fetch and EventSource transports). Idle timeout + abort handling live here. */
export const intelligenceStreamService = {
  selectAgentStreamTransport(
    body: IntelligenceAgentQueryBody
  ): IntelligenceAgentStreamTransport {
    const promptLength = body.prompt?.trim().length ?? 0;
    const sqlLength = body.sql?.trim().length ?? 0;
    const chainsCount = body.chains?.length ?? 0;
    const contractAddressesCount = body.contractAddresses?.length ?? 0;
    const walletAddressesCount = body.walletAddresses?.length ?? 0;
    const contractsCount = body.contracts?.length ?? 0;

    if (contractsCount > 0) return "post";
    if (promptLength > 400 || sqlLength > 600) return "post";
    if (chainsCount > 4) return "post";
    if (contractAddressesCount > 4 || walletAddressesCount > 4) return "post";

    const queryLength = buildAgentStreamSearchParams(body).toString().length;
    return queryLength > 1400 ? "post" : "get";
  },

  buildAgentStreamUrl(body: IntelligenceAgentQueryBody, orgId?: string) {
    const params = buildAgentStreamSearchParams(body);
    if (typeof orgId === "string" && orgId.trim().length > 0) {
      params.set("orgId", orgId.trim());
    }
    const queryString = params.toString();
    return queryString.length > 0
      ? `/api/v1/intelligence/query/agent/query/stream?${queryString}`
      : "/api/v1/intelligence/query/agent/query/stream";
  },

  async streamAgentQueryViaFetch(
    body: IntelligenceAgentQueryBody,
    options?: IntelligenceFetchStreamOptions
  ) {
    const orgId = pickOrgId(options?.orgId) ?? undefined;
    const transport =
      options?.transport ?? this.selectAgentStreamTransport(body);
    const headers: Record<string, string> = {
      Accept: "text/event-stream",
    };
    if (orgId) headers["x-org-id"] = orgId;
    if (transport === "post") {
      headers["Content-Type"] = "application/json";
    }

    const response = await fetch(
      this.buildAgentStreamUrl(
        transport === "get" ? body : {},
        transport === "get" ? orgId : undefined
      ),
      {
        method: transport === "get" ? "GET" : "POST",
        credentials: "include",
        headers,
        signal: options?.signal,
        body: transport === "post" ? JSON.stringify(body) : undefined,
      }
    );

    if (!response.ok || !response.body) {
      const fallback = `Intelligence stream failed (${response.status})`;
      const text = await response.text().catch(() => "");
      const message = text.trim().length > 0 ? text.trim() : fallback;
      throw new Error(message);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    const emitEvent = (chunk: string) => {
      const lines = chunk.split("\n");
      let eventType: string | undefined;
      const dataLines: string[] = [];

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.length === 0 || trimmed.startsWith(":")) continue;
        if (trimmed.startsWith("event:")) {
          eventType = trimmed.slice("event:".length).trim() || undefined;
          continue;
        }
        if (trimmed.startsWith("data:")) {
          dataLines.push(trimmed.slice("data:".length).trim());
        }
      }

      if (dataLines.length === 0) return;
      options?.onEvent?.(toStreamEvent(eventType, dataLines.join("\n")));
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split("\n\n");
      buffer = events.pop() ?? "";
      events.forEach(emitEvent);
    }

    const finalChunk = buffer.trim();
    if (finalChunk.length > 0) emitEvent(finalChunk);
  },

  async streamAgentQueryViaEventSource(
    body: IntelligenceAgentQueryBody,
    options?: IntelligenceStreamOptionsBase
  ) {
    const EventSourceCtor = globalThis.EventSource;
    if (!EventSourceCtor) {
      return this.streamAgentQueryViaFetch(body, {
        ...options,
        transport: "get",
      });
    }

    const orgId = pickOrgId(options?.orgId) ?? undefined;
    const url = this.buildAgentStreamUrl(body, orgId);

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const eventSource = new EventSourceCtor(url, { withCredentials: true });
      const listeners = new Map<
        string,
        (event: MessageEvent<string>) => void
      >();

      const cleanup = () => {
        if (options?.signal) {
          options.signal.removeEventListener("abort", handleAbort);
        }
        for (const [type, handler] of listeners.entries()) {
          eventSource.removeEventListener(type, handler as EventListener);
        }
        eventSource.onerror = null;
        eventSource.close();
      };

      const settle = (callback: () => void) => {
        if (settled) return;
        settled = true;
        cleanup();
        callback();
      };

      const handleAbort = () => {
        settle(() => reject(createAbortError()));
      };

      if (options?.signal) {
        if (options.signal.aborted) {
          handleAbort();
          return;
        }
        options.signal.addEventListener("abort", handleAbort, { once: true });
      }

      AGENT_STREAM_EVENT_TYPES.forEach((type) => {
        const handler = (event: MessageEvent<string>) => {
          const nextEvent = toStreamEvent(type, event.data);
          options?.onEvent?.(nextEvent);
          if (nextEvent.type === "final") {
            settle(resolve);
          }
          if (nextEvent.type === "error") {
            settle(() => reject(new Error("Intelligence stream failed")));
          }
        };
        listeners.set(type, handler);
        eventSource.addEventListener(type, handler as EventListener);
      });

      const messageHandler = (event: MessageEvent<string>) => {
        options?.onEvent?.(toStreamEvent(undefined, event.data));
      };
      listeners.set("message", messageHandler);
      eventSource.addEventListener("message", messageHandler as EventListener);

      eventSource.onerror = () => {
        settle(() => reject(new Error("Intelligence stream failed")));
      };
    });
  },

  async streamAgentQuery(
    body: IntelligenceAgentQueryBody,
    options?: IntelligenceStreamOptions
  ) {
    const transport =
      options?.transport && options.transport !== "auto"
        ? options.transport
        : this.selectAgentStreamTransport(body);

    return runWithStreamIdleTimeout(
      {
        signal: options?.signal,
        timeoutMs: options?.idleTimeoutMs ?? AGENT_STREAM_IDLE_TIMEOUT_MS,
      },
      ({ signal, touch }) => {
        const streamOptions = {
          ...options,
          signal,
          onEvent: (event: IntelligenceAgentStreamEvent) => {
            touch();
            options?.onEvent?.(event);
          },
        };
        return transport === "get" && options?.preferNativeEventSource
          ? this.streamAgentQueryViaEventSource(body, streamOptions)
          : this.streamAgentQueryViaFetch(body, {
              ...streamOptions,
              transport,
            });
      }
    );
  },
};
