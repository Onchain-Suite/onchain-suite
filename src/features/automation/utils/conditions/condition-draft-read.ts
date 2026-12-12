import type {
  ConditionNode,
  ConditionValue,
  ContactCondition,
  EventWhere,
} from "@/automation/contracts";
import { nextDraftId } from "@/automation/utils/conditions/condition-draft-factories";
import type {
  ConditionDraft,
  GroupMode,
  LeafDraft,
  RowDraft,
  WhereDraft,
} from "@/automation/utils/conditions/condition-draft-types";

/* ------------------------------------------------------------------ */
/* Wire → draft                                                        */
/* ------------------------------------------------------------------ */

const valueText = (value: ConditionValue | undefined): string => {
  if (value === undefined) return "";
  if (Array.isArray(value)) return value.map(String).join(", ");
  return String(value);
};

const isGroup = (
  node: ConditionNode
): node is { all: ConditionNode[] } | { any: ConditionNode[] } =>
  "all" in node || "any" in node;

interface GroupOfResult {
  mode: GroupMode;
  children: ConditionNode[];
}

const groupOf = (
  node: { all: ConditionNode[] } | { any: ConditionNode[] }
): GroupOfResult =>
  "all" in node
    ? { mode: "all", children: node.all }
    : { mode: "any", children: node.any };

/** Every leaf under a node, depth-first. */
export const leavesOf = (node: ConditionNode): ContactCondition[] =>
  isGroup(node) ? groupOf(node).children.flatMap(leavesOf) : [node];

export const whereToDraft = (where: EventWhere): WhereDraft => ({
  id: nextDraftId(),
  path: where.path,
  op: where.op,
  value: valueText(where.value),
});

export const leafToDraft = (leaf: ContactCondition): LeafDraft => {
  if (leaf.kind === "event") {
    return {
      id: nextDraftId(),
      kind: "event",
      event: leaf.event,
      op: leaf.op,
      since: leaf.since === "entry" ? "entry" : "days",
      sinceDays: leaf.since === "entry" ? "7" : String(leaf.since.days),
      where: (leaf.where ?? []).map(whereToDraft),
    };
  }
  return {
    id: nextDraftId(),
    kind: "field",
    key: leaf.key,
    op: leaf.op,
    value: Array.isArray(leaf.value) ? "" : valueText(leaf.value),
    values: Array.isArray(leaf.value) ? leaf.value.map(String) : [],
  };
};

export const conditionToDraft = (
  node: ConditionNode | null
): ConditionDraft => {
  if (!node) return { mode: "all", rows: [] };
  if (!isGroup(node)) return { mode: "all", rows: [leafToDraft(node)] };
  const { mode, children } = groupOf(node);
  return {
    mode,
    rows: children.map((child): RowDraft => {
      if (!isGroup(child)) return leafToDraft(child);
      const sub = groupOf(child);
      // A third level is invalid on the backend; flatten it rather than drop it.
      return {
        id: nextDraftId(),
        kind: "group",
        mode: sub.mode,
        children: sub.children.flatMap(leavesOf).map(leafToDraft),
      };
    }),
  };
};
