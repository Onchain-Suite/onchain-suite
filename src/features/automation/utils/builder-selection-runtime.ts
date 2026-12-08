import type { Node } from "@/automation/types/flow-graph";
import { pickText } from "@/automation/utils/coerce";

export type RuntimeTriggerType =
  | "segment_entered"
  | "form_submitted"
  | "list_joined"
  | "email_opened"
  | "health_threshold"
  | "onchain_event";

/**
 * Which synthetic test event a trigger node should send (null: it has none).
 * Checked in order, so "defi" wins over "health" and "health" over the
 * on-chain default.
 */
export const runtimeTriggerTypeFor = (
  node: Pick<Node, "type"> | null,
  data: Record<string, unknown>
): RuntimeTriggerType | null => {
  if (node?.type !== "trigger") return null;
  const nodeType = pickText(
    data.nodeType,
    data.triggerType,
    data.type
  ).toLowerCase();
  const label = pickText(data.label).toLowerCase();

  // The DeFi Health Factor trigger has no runtime ingest endpoint - it is
  // tested by the "Run now" sweep instead. Checked first: its type contains
  // "health", which would otherwise fall into the contact-score branch.
  if (nodeType.includes("defi")) return null;
  if (nodeType.includes("segment") || label.includes("segment")) {
    return "segment_entered";
  }
  if (nodeType.includes("form") || label.includes("form")) {
    return "form_submitted";
  }
  if (
    nodeType.includes("list_joined") ||
    nodeType.includes("joined") ||
    label.includes("joined a list")
  ) {
    return "list_joined";
  }
  if (nodeType.includes("email") || label.includes("email")) {
    return "email_opened";
  }
  if (nodeType.includes("health") || label.includes("health")) {
    return "health_threshold";
  }
  return "onchain_event";
};
