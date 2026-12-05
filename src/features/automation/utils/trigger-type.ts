import { isJsonObject } from "@/lib/utils";

/*
 * Which trigger a node really is.
 *
 * A trigger arrives on the canvas in more than one shape. A trigger dragged
 * from the palette records its type in `data.triggerType`. A trigger built
 * from a template sits on the generic `"trigger"` card and records its type
 * only in `data.nodeType` / `data.type` (template-graph.ts). A trigger loaded
 * from the backend may carry its type as the node type itself.
 *
 * Reading `data.triggerType || node.type` misses the template shape: it lands
 * on `"trigger"`, which reads as a generic on-chain trigger, so every
 * off-chain template ("Joins your list") was told it needed a contract and the
 * go-live gate refused to publish it. Every place that asks "which trigger is
 * this" goes through here so they cannot disagree again.
 */

const GENERIC_CARD = "trigger";

const text = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

/**
 * The real trigger type for a node, given the type something already decided
 * on (`declared`, usually `data.triggerType || node.type`). When that is empty
 * or only the generic card key, the node's own data is asked instead. Returns
 * `"trigger"` only when nothing better is recorded anywhere, which is a legacy
 * generic on-chain trigger.
 */
export const resolveTriggerType = (
  declared: unknown,
  data: unknown
): string => {
  const given = text(declared);
  if (given.length > 0 && given !== GENERIC_CARD) return given;
  const d = isJsonObject(data) ? data : {};
  const recorded = text(d.triggerType) || text(d.nodeType) || text(d.type);
  if (recorded.length > 0 && recorded !== GENERIC_CARD) return recorded;
  return given;
};

export interface NodeTriggerTypeParams {
  type?: string | null;
  data?: unknown;
}

/** `resolveTriggerType` for a canvas node (`{ type, data }`). */
export const nodeTriggerType = (node: NodeTriggerTypeParams): string => {
  const d = isJsonObject(node.data) ? node.data : {};
  return resolveTriggerType(text(d.triggerType) || text(node.type), d);
};
