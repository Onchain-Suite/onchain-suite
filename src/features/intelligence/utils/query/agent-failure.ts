import { isJsonObject } from "@/lib/utils";

import { collectObjectCandidates } from "./agent-stream";
import { pickFirstText } from "./row-cells";
import { MCP_FAILURE_GUIDANCE } from "@/features/intelligence/constants/query";
import type {
  AgentFailureContext,
  AgentFailureReport,
} from "@/features/intelligence/types/query";

export const guidanceForAgentFailure = (
  message: string,
  statusCode?: number
): string | undefined => {
  const matched = MCP_FAILURE_GUIDANCE.find((entry) =>
    entry.match.test(message)
  );
  if (matched) return matched.guidance;
  if (statusCode === 503) {
    return "The on-chain agent is temporarily unavailable. Try again shortly - if this persists, the backend service may need attention.";
  }
  return undefined;
};

export const toAgentFailureReport = (
  error: unknown,
  context: AgentFailureContext
): AgentFailureReport => {
  const candidates = [
    ...collectObjectCandidates(error),
    ...(error instanceof Error ? collectObjectCandidates(error.cause) : []),
  ];
  const message =
    (error instanceof Error && error.message.trim().length > 0
      ? error.message
      : undefined) ??
    candidates
      .map((candidate) =>
        pickFirstText(
          candidate.message,
          isJsonObject(candidate.response)
            ? candidate.response.message
            : undefined,
          isJsonObject(candidate.response) &&
            isJsonObject(candidate.response.data)
            ? candidate.response.data.message
            : undefined,
          isJsonObject(candidate.error) ? candidate.error.message : undefined
        )
      )
      .find(Boolean) ??
    "Failed to run the on-chain agent";
  const statusCode = candidates
    .map((candidate) => {
      const directStatus = candidate.status;
      const nestedResponse = isJsonObject(candidate.response)
        ? candidate.response
        : undefined;
      const nestedStatus = nestedResponse?.status;
      return typeof directStatus === "number"
        ? directStatus
        : typeof nestedStatus === "number"
          ? nestedStatus
          : undefined;
    })
    .find((value): value is number => typeof value === "number");
  const requestId = candidates
    .map((candidate) =>
      pickFirstText(
        candidate.requestId,
        candidate.traceId,
        candidate.correlationId,
        isJsonObject(candidate.error) ? candidate.error.requestId : undefined
      )
    )
    .find(Boolean);
  const conversationId =
    candidates
      .map((candidate) => pickFirstText(candidate.conversationId))
      .find(Boolean) ??
    context.conversationId ??
    undefined;

  return {
    message,
    guidance: guidanceForAgentFailure(message, statusCode),
    statusCode,
    requestId,
    conversationId,
    prompt: context.prompt,
    at: new Date().toISOString(),
  };
};

export const formatAgentFailureReport = (report: AgentFailureReport) =>
  [
    report.guidance ?? null,
    report.guidance ? "" : null,
    `Time: ${report.at}`,
    typeof report.statusCode === "number"
      ? `Status: ${report.statusCode}`
      : null,
    report.requestId ? `Request ID: ${report.requestId}` : null,
    report.conversationId ? `Conversation ID: ${report.conversationId}` : null,
    report.prompt ? `Prompt: ${report.prompt}` : null,
    `Message: ${report.message}`,
  ]
    .filter((line): line is string => typeof line === "string")
    .join("\n");
