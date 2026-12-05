import { isJsonObject } from "@/lib/utils";

import type {
  IntelligenceAgentQueryBody,
  IntelligenceAgentStreamEvent,
} from "../contracts";

/** Pure helpers of the agent SSE stream (query string, event parsing). */

export const appendUniqueSearchParams = (
  params: URLSearchParams,
  key: string,
  values?: string[]
) => {
  if (!Array.isArray(values)) return;
  const seen = new Set<string>();
  for (const value of values) {
    const trimmed = value.trim();
    if (trimmed.length === 0 || seen.has(trimmed)) continue;
    seen.add(trimmed);
    params.append(key, trimmed);
  }
};

export const buildAgentStreamSearchParams = (
  input: IntelligenceAgentQueryBody
) => {
  const params = new URLSearchParams();

  if (input.prompt) params.set("prompt", input.prompt);
  if (input.sql) params.set("sql", input.sql);
  if (input.protocol) params.set("protocol", input.protocol);
  if (input.chain) params.set("chain", input.chain);
  if (input.contractAddress) {
    params.set("contractAddress", input.contractAddress);
  }
  if (input.walletAddress) params.set("walletAddress", input.walletAddress);
  if (input.mode) params.set("mode", input.mode);
  if (typeof input.maxSteps === "number") {
    params.set("maxSteps", String(input.maxSteps));
  }
  if (typeof input.useProjectSettings === "boolean") {
    params.set("useProjectSettings", String(input.useProjectSettings));
  }
  if (typeof input.useProtocolRegistry === "boolean") {
    params.set("useProtocolRegistry", String(input.useProtocolRegistry));
  }

  appendUniqueSearchParams(params, "chains", input.chains);
  appendUniqueSearchParams(
    params,
    "contractAddresses",
    input.contractAddresses
  );
  appendUniqueSearchParams(params, "walletAddresses", input.walletAddresses);

  if (Array.isArray(input.contracts)) {
    for (const contract of input.contracts) {
      const address = contract.address.trim();
      if (address.length === 0) continue;
      const payload: Record<string, string> = { address };
      if (contract.chain?.trim()) payload.chain = contract.chain.trim();
      if (contract.label?.trim()) payload.label = contract.label.trim();
      params.append("contracts", JSON.stringify(payload));
    }
  }

  return params;
};

export const parseSseEventData = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};

export const toStreamEvent = (
  eventType: string | undefined,
  rawData: string
): IntelligenceAgentStreamEvent => {
  const parsed = parseSseEventData(rawData);
  return {
    type:
      eventType ??
      (isJsonObject(parsed) && typeof parsed.type === "string"
        ? parsed.type
        : undefined),
    data: parsed,
  };
};

export const AGENT_STREAM_EVENT_TYPES = [
  "started",
  "planner_ready",
  "resource_context",
  "tools_discovered",
  "step_started",
  "decision",
  "validation_issue",
  "tool_call_started",
  "tool_call_result",
  "clarification",
  "summarizing",
  "answer_token",
  "final",
  "error",
] as const;

export const createAbortError = () => {
  if (typeof DOMException !== "undefined") {
    return new DOMException("The SSE stream was aborted.", "AbortError");
  }
  return new Error("The SSE stream was aborted.");
};
