import { isJsonObject } from "@/lib/utils";

import type {
  IntelligenceAgentStructuredResult,
  IntelligenceProposedAction,
} from "@/features/intelligence/intelligence.service";

/**
 * A confirm-gated action the agent proposed but did NOT run. A proposal is a
 * single object row (tool + summary + args), which the "meaningful rows" guard
 * would otherwise treat as empty, so it is read before that guard. Null when
 * the result is not a proposal or names no tool.
 */
export const toProposedAction = (
  structuredResult: IntelligenceAgentStructuredResult
): IntelligenceProposedAction | null => {
  if (structuredResult.kind !== "proposed_action") return null;
  const row = isJsonObject(structuredResult.rows?.[0])
    ? (structuredResult.rows[0] as Record<string, unknown>)
    : {};
  const tool =
    typeof row.tool === "string" && row.tool.length > 0
      ? row.tool
      : (structuredResult.toolName ?? "");
  if (!tool) return null;
  const summary =
    typeof row.summary === "string" && row.summary.length > 0
      ? row.summary
      : (structuredResult.summary ?? "The assistant wants to take an action.");
  const args = isJsonObject(row.args) ? row.args : {};
  return { proposed: true, tool, summary, args };
};
