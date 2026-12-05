import { isJsonObject } from "@/lib/utils";

import {
  pickFirstText,
  pickUnknownArray,
  prettifyColumnLabel,
} from "./row-cells";
import { TOOL_SOURCE_RULES } from "@/features/intelligence/constants/query";
import type {
  IntelligenceAgentQueryResponse,
  IntelligenceAgentStep,
  IntelligenceAgentStreamEvent,
} from "@/features/intelligence/intelligence.service";
import type { StreamActivityEntry } from "@/features/intelligence/types/query";

export const collectObjectCandidates = (
  payload: unknown
): Array<Record<string, unknown>> => {
  if (!isJsonObject(payload)) return [];
  const queue: Array<Record<string, unknown>> = [
    payload as Record<string, unknown>,
  ];
  const seen = new Set<Record<string, unknown>>();
  const candidates: Array<Record<string, unknown>> = [];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || seen.has(current)) continue;
    seen.add(current);
    candidates.push(current);
    [
      "data",
      "parsedText",
      "textContent",
      "raw",
      "result",
      "response",
      "final",
      "payload",
    ].forEach((key) => {
      const nested = current[key];
      if (isJsonObject(nested)) {
        queue.push(nested as Record<string, unknown>);
      }
    });
  }

  return candidates;
};

/**
 * Strip the underlying data provider's branding from any agent step text before
 * it reaches the UI, so the activity timeline reads as a clean, generic thinking
 * process (like Claude's). Covers the current provider (Alchemy) and the legacy
 * names still present in older runs (GoldRush / the "MCP" wire word). The backend
 * endpoint keys keep their names; this only touches human-facing copy.
 */
export const sanitizeAgentText = (text: string): string =>
  text
    .replace(/(?:GoldRush\s+)?(?:Alchemy\s+)?MCP\s+agent/gi, "on-chain agent")
    .replace(/\bAlchemy\s+agent\b/gi, "on-chain agent")
    .replace(/GoldRush[\s_-]+MCP/gi, "")
    .replace(/GoldRush/gi, "")
    .replace(/\bAlchemy\b/gi, "")
    .replace(/\bMCP\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s_-]+/, "")
    .trim();

export const toolSources = (name?: string): string[] | undefined => {
  const n = (name ?? "").trim().toLowerCase();
  if (!n) return undefined;
  for (const [re, label] of TOOL_SOURCE_RULES) if (re.test(n)) return [label];
  return undefined;
};

export const toStreamActivityEntry = (event: IntelligenceAgentStreamEvent) => {
  const eventType = event.type ?? "update";
  const candidates = collectObjectCandidates(event.data);
  const [first] = candidates;
  const rawToolName = candidates
    .map((candidate) =>
      pickFirstText(candidate.toolName, candidate.name, candidate.title)
    )
    .find(Boolean);
  const toolName = rawToolName ? sanitizeAgentText(rawToolName) : undefined;
  const rawDetail = candidates
    .map((candidate) =>
      pickFirstText(
        candidate.message,
        candidate.description,
        candidate.summary,
        candidate.rationale,
        candidate.question,
        candidate.answer
      )
    )
    .find(Boolean);
  const detail = rawDetail ? sanitizeAgentText(rawDetail) : undefined;

  switch (eventType) {
    case "started":
      return {
        label: "Thought process",
        detail:
          detail ??
          "Working through the request and connecting to the on-chain agent.",
        tone: "default" as const,
        kind: "plan" as const,
      };
    case "planner_ready":
      return {
        label: "Execution plan ready",
        detail:
          detail ??
          "Pressure-testing the best route before running any live calls.",
        tone: "default" as const,
        kind: "plan" as const,
      };
    case "resource_context":
      return {
        label: "Context loaded",
        detail:
          detail ??
          `${pickUnknownArray(first?.resources).length || "Relevant"} resources were loaded.`,
        tone: "default" as const,
        kind: "context" as const,
        sources: ["Memory"],
      };
    case "tools_discovered":
      return {
        label: "Tool path selected",
        detail:
          detail ??
          `${pickUnknownArray(first?.tools).length || "Relevant"} tools are in play for this request.`,
        tone: "default" as const,
        kind: "tools" as const,
      };
    case "step_started":
      return {
        label: "Next step",
        detail:
          detail ??
          toolName ??
          "Preparing the next reasoning step for the request.",
        tone: "default" as const,
        kind: "plan" as const,
      };
    case "decision":
      return {
        label: "Decision made",
        detail: detail ?? toolName ?? "The agent selected the next action.",
        tone: "default" as const,
        kind: "decision" as const,
        sources: toolSources(toolName),
      };
    case "validation_issue":
      return {
        label: "Input adjusted",
        detail:
          detail ?? "The request arguments needed a small normalization step.",
        tone: "warning" as const,
        kind: "adjust" as const,
      };
    case "tool_call_started":
      return {
        label: "Tool running",
        detail:
          toolName ?? detail ?? "Executing a live tool against the provider.",
        tone: "default" as const,
        kind: "tool" as const,
        sources: toolSources(toolName),
      };
    case "tool_call_result":
      return {
        label: "Tool returned",
        detail:
          toolName ??
          detail ??
          "Received provider output and folded it into the answer.",
        tone: "success" as const,
        kind: "tool" as const,
        sources: toolSources(toolName),
      };
    case "clarification":
      return {
        label: "Clarification needed",
        detail: detail ?? "The agent needs one more detail",
        tone: "warning" as const,
        kind: "clarify" as const,
      };
    case "summarizing":
      return {
        label: "Composing answer",
        detail: detail ?? "Turning the output into a product-ready response.",
        tone: "default" as const,
        kind: "writing" as const,
      };
    case "final":
      return {
        label: "Answer ready",
        detail: detail ?? "The on-chain agent finished successfully.",
        tone: "success" as const,
        kind: "done" as const,
      };
    case "error":
      return {
        label: "Error",
        detail:
          detail ?? "The stream failed and could not finish this request.",
        tone: "error" as const,
        kind: "error" as const,
      };
    default:
      return {
        label: prettifyColumnLabel(eventType),
        detail: detail ?? toolName ?? "The agent returned another update.",
        tone: "default" as const,
        kind: "update" as const,
      };
  }
};

/**
 * Pull the incremental answer text out of an `answer_token` SSE event so the
 * answer can type out live (like Claude Code) while the durable query is still
 * in flight. The backend may carry the piece under a few keys, or as the raw
 * data string. Whitespace is preserved deliberately - a token is often a single
 * space or a partial word - so this does NOT go through the trimming
 * `pickFirstText`. Returns null for any non-answer_token event.
 */
export const extractAnswerToken = (
  event: IntelligenceAgentStreamEvent
): string | null => {
  if (event.type !== "answer_token") return null;
  const fromKey = collectObjectCandidates(event.data)
    .map((candidate) =>
      [
        candidate.token,
        candidate.delta,
        candidate.text,
        candidate.content,
        candidate.chunk,
      ].find((value) => typeof value === "string")
    )
    .find((value): value is string => typeof value === "string");
  if (typeof fromKey === "string") return fromKey;
  if (typeof event.data === "string") return event.data;
  return null;
};

export const extractConversationId = (payload: unknown) =>
  collectObjectCandidates(payload)
    .map((candidate) => pickFirstText(candidate.conversationId))
    .find(Boolean);

export const isAbortError = (error: unknown) =>
  error instanceof Error && error.name === "AbortError";

export const toStreamStep = (
  event: IntelligenceAgentStreamEvent
): IntelligenceAgentStep | null => {
  const eventType = event.type ?? "";
  if (
    eventType !== "tool_call_started" &&
    eventType !== "tool_call_result" &&
    eventType !== "decision"
  ) {
    return null;
  }

  const candidates = collectObjectCandidates(event.data);
  const toolName = candidates
    .map((candidate) =>
      pickFirstText(candidate.toolName, candidate.name, candidate.title)
    )
    .find(Boolean);
  const description = candidates
    .map((candidate) =>
      pickFirstText(
        candidate.description,
        candidate.summary,
        candidate.message,
        candidate.rationale
      )
    )
    .find(Boolean);

  if (!toolName && !description) return null;

  return {
    toolName,
    title: toolName,
    description,
  };
};

export const toStreamFinalResponse = (
  event: IntelligenceAgentStreamEvent,
  collectedSteps: IntelligenceAgentStep[]
): IntelligenceAgentQueryResponse | null => {
  const candidates = collectObjectCandidates(event.data);
  const responseCandidate =
    candidates.find(
      (candidate) =>
        "answer" in candidate ||
        "question" in candidate ||
        "status" in candidate ||
        "mode" in candidate
    ) ?? null;

  if (!responseCandidate) return null;

  const response = {
    ...responseCandidate,
  } as IntelligenceAgentQueryResponse;

  if (
    (!Array.isArray(response.steps) || response.steps.length === 0) &&
    collectedSteps.length > 0
  ) {
    response.steps = collectedSteps;
  }

  return response;
};

export const getFallbackReasoningActivity = (
  recovering: boolean,
  prompt?: string
): StreamActivityEntry[] => {
  const trimmed = (prompt ?? "").replace(/\s+/g, " ").trim();
  const questionRef =
    trimmed.length > 0
      ? `“${trimmed.length > 72 ? `${trimmed.slice(0, 72)}…` : trimmed}”`
      : "your question";
  return [
    {
      id: "session",
      label: "Reading your question",
      detail: `Working out what ${questionRef} needs from live onchain data.`,
      tone: "default",
      kind: "plan",
    },
    {
      id: "coverage",
      label: "Fetching onchain data",
      detail:
        "Pulling the wallets, tokens, and activity your answer depends on across the covered chains.",
      tone: "default",
      kind: "tool",
    },
    {
      id: "result-path",
      label: recovering ? "Almost there" : "Writing your answer",
      detail: recovering
        ? "The connection recovered - finishing your answer now."
        : "Turning the data into a clear answer.",
      tone: recovering ? "warning" : "success",
      kind: recovering ? "adjust" : "writing",
    },
  ];
};
