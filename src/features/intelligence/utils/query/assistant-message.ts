import { isStructuredResult, normalizeStructuredRows } from "./result-shaping";
import type {
  IntelligenceAgentQueryResponse,
  IntelligenceAgentStep,
} from "@/features/intelligence/intelligence.service";
import type { ChatMessage } from "@/features/intelligence/types/query";

type ToolStep = NonNullable<ChatMessage["toolSteps"]>[number];

const optionalString = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

/** First four steps that carry content; contentless ones render as bare "Step N" boxes. */
export const toAssistantToolSteps = (
  steps: IntelligenceAgentStep[] | undefined
): ToolStep[] | undefined =>
  Array.isArray(steps)
    ? steps
        .map((step) => ({
          toolName: optionalString(step.toolName),
          title: optionalString(step.title),
          description: optionalString(step.description),
        }))
        .filter(
          (step) => step.title ?? step.toolName ?? step.description ?? false
        )
        .slice(0, 4)
    : undefined;

/**
 * The chat message an agent response commits to the thread: a clarifying
 * question, an answer (text and/or structured rows), or nothing when the
 * response carries neither.
 */
export const buildAssistantMessage = (
  res: IntelligenceAgentQueryResponse
): ChatMessage | null => {
  const toolSteps = toAssistantToolSteps(res.steps);
  const structuredResult = isStructuredResult(res.structuredResult)
    ? {
        ...res.structuredResult,
        rows: normalizeStructuredRows(res.structuredResult.rows),
      }
    : null;
  const rationale = optionalString(res.rationale);
  const confidence =
    typeof res.confidence === "number" ? res.confidence : undefined;

  if (
    res.status === "needs_clarification" &&
    typeof res.question === "string" &&
    res.question.trim().length > 0
  ) {
    return {
      id: `assistant-${Date.now()}`,
      role: "assistant",
      content: res.question,
      kind: "question",
      rationale,
      confidence,
      queryReady: false,
      toolSteps,
      mode: res.mode,
      conversationId: res.conversationId,
      structuredResult: null,
    };
  }

  if (
    res.status === "answered" &&
    (structuredResult ||
      (typeof res.answer === "string" && res.answer.trim().length > 0))
  ) {
    const hasQueryId =
      typeof res.queryId === "string" && res.queryId.length > 0;
    return {
      id: `assistant-${Date.now()}`,
      role: "assistant",
      content: typeof res.answer === "string" ? res.answer : "",
      kind: "answer",
      rationale,
      confidence,
      queryReady: hasQueryId,
      queryId: hasQueryId ? res.queryId : undefined,
      toolSteps,
      mode: res.mode,
      conversationId: res.conversationId,
      structuredResult,
    };
  }

  return null;
};
