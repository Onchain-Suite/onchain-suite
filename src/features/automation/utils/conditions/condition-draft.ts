import {
  isListFieldOp,
  isListWhereOp,
  isNumericOp,
  isValuelessFieldOp,
} from "./field-operators";
import type {
  ConditionNode,
  ConditionValue,
  ContactCondition,
  EventCondition,
  EventOp,
  EventWhere,
  EventWhereOp,
  FieldCondition,
  FieldOp,
} from "@/features/automation/contracts/conditions";
import type { ContactFieldType } from "@/features/automation/contracts/contact-fields";

/*
 * The condition editor's own state, and its mapping to and from the wire
 * `ConditionNode`. The editor cannot work on the wire shape directly: rows
 * need stable ids (an index key remounts the wrong row when one is removed),
 * and a value has to survive being half-typed ("12." is not a number yet, a
 * list is typed as "gold, silver"). So the editor edits a draft and emits the
 * node; this module is the only place the two meet.
 *
 * The draft is at most two group levels deep, which is the backend's limit:
 * the root group, and sub-groups of leaves under it.
 */

export type GroupMode = "all" | "any";
export type LeafKind = ContactCondition["kind"];

export interface WhereDraft {
  id: string;
  path: string;
  op: EventWhereOp;
  value: string;
}

export interface EventLeafDraft {
  id: string;
  kind: "event";
  event: string;
  op: EventOp;
  since: "entry" | "days";
  /** Text of the day count, kept as typed. */
  sinceDays: string;
  where: WhereDraft[];
}

export interface FieldLeafDraft {
  id: string;
  kind: "field";
  key: string;
  op: FieldOp;
  /** Scalar value, or a comma-separated list for a text `in`. */
  value: string;
  /** Picked options, for an enum `in`. */
  values: string[];
}

export type LeafDraft = EventLeafDraft | FieldLeafDraft;

export interface SubgroupDraft {
  id: string;
  kind: "group";
  mode: GroupMode;
  children: LeafDraft[];
}

export type RowDraft = LeafDraft | SubgroupDraft;

export interface ConditionDraft {
  mode: GroupMode;
  rows: RowDraft[];
}

/** Looks up a field's declared type; undefined for an unknown key. */
export type FieldTypeOf = (key: string) => ContactFieldType | undefined;

let sequence = 0;
export const nextDraftId = (): string => {
  sequence += 1;
  return `cd${sequence}`;
};

export const emptyEventLeaf = (event = ""): EventLeafDraft => ({
  id: nextDraftId(),
  kind: "event",
  event,
  op: "happened",
  since: "entry",
  sinceDays: "7",
  where: [],
});

export const emptyFieldLeaf = (
  key = "",
  op: FieldOp = "eq"
): FieldLeafDraft => ({
  id: nextDraftId(),
  kind: "field",
  key,
  op,
  value: "",
  values: [],
});

export const emptyWhere = (): WhereDraft => ({
  id: nextDraftId(),
  path: "",
  op: "eq",
  value: "",
});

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

const groupOf = (
  node: { all: ConditionNode[] } | { any: ConditionNode[] }
): { mode: GroupMode; children: ConditionNode[] } =>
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

/* ------------------------------------------------------------------ */
/* Draft → wire                                                        */
/* ------------------------------------------------------------------ */

/**
 * A typed number when the text is one, else the trimmed text, so the backend
 * rejects it with a FIELD_VALUE_INVALID on this row instead of the editor
 * silently dropping what was typed. Empty is "no value".
 */
const numberOrText = (text: string): ConditionValue | undefined => {
  const trimmed = text.trim();
  if (trimmed === "") return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : trimmed;
};

const splitList = (text: string): string[] =>
  text
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

const textOrNothing = (text: string): string | undefined => {
  const trimmed = text.trim();
  return trimmed === "" ? undefined : trimmed;
};

const fieldValue = (
  leaf: FieldLeafDraft,
  type: ContactFieldType | undefined
): ConditionValue | undefined => {
  if (isValuelessFieldOp(leaf.op)) return undefined;
  if (isListFieldOp(leaf.op)) {
    const list = leaf.values.length > 0 ? leaf.values : splitList(leaf.value);
    if (list.length === 0) return undefined;
    return type === "number"
      ? list.map((item) => {
          const n = Number(item);
          return Number.isFinite(n) ? n : item;
        })
      : list;
  }
  if (isNumericOp(leaf.op) || type === "number")
    return numberOrText(leaf.value);
  return textOrNothing(leaf.value);
};

const fieldToNode = (
  leaf: FieldLeafDraft,
  typeOf: FieldTypeOf
): FieldCondition => {
  const key = leaf.key.trim();
  const value = fieldValue(leaf, typeOf(key));
  return value === undefined
    ? { kind: "field", key, op: leaf.op }
    : { kind: "field", key, op: leaf.op, value };
};

export const whereToNode = (where: WhereDraft): EventWhere => {
  const path = where.path.trim();
  if (where.op === "exists") return { path, op: where.op };
  const value = isListWhereOp(where.op)
    ? splitList(where.value)
    : isNumericOp(where.op)
      ? numberOrText(where.value)
      : textOrNothing(where.value);
  const empty = value === undefined || (Array.isArray(value) && !value.length);
  return empty ? { path, op: where.op } : { path, op: where.op, value };
};

const eventToNode = (leaf: EventLeafDraft): EventCondition => {
  const node: EventCondition = {
    kind: "event",
    event: leaf.event.trim(),
    op: leaf.op,
    // An unreadable day count goes out as 0 so the backend names this row
    // (EVENT_SINCE_INVALID) rather than the editor quietly picking a number.
    since:
      leaf.since === "entry"
        ? "entry"
        : { days: Math.trunc(Number(leaf.sinceDays)) || 0 },
  };
  // A filter row left completely blank is an unfinished click, not a rule.
  const where = leaf.where
    .filter((w) => w.path.trim() !== "" || w.value.trim() !== "")
    .map(whereToNode);
  if (where.length > 0) node.where = where;
  return node;
};

export const leafToNode = (
  leaf: LeafDraft,
  typeOf: FieldTypeOf
): ContactCondition =>
  leaf.kind === "event" ? eventToNode(leaf) : fieldToNode(leaf, typeOf);

export interface DraftConversion {
  /** Null when the draft has no rows. */
  node: ConditionNode | null;
  /**
   * Where each draft row (leaf or sub-group) landed in `node`, as the path the
   * backend reports issues against (`""`, `any[1]`, `all[0].any[2]`).
   */
  rowPaths: Map<string, string>;
}

/**
 * The wire condition for a draft. One leaf goes out bare (no one-item group);
 * an empty sub-group is dropped, since the backend rejects empty groups and an
 * empty group has no meaning to keep.
 */
export const draftToCondition = (
  draft: ConditionDraft,
  typeOf: FieldTypeOf
): DraftConversion => {
  const rowPaths = new Map<string, string>();
  const rows = draft.rows.filter(
    (row) => row.kind !== "group" || row.children.length > 0
  );
  if (rows.length === 0) return { node: null, rowPaths };

  const [only] = rows;
  if (rows.length === 1 && only.kind !== "group") {
    rowPaths.set(only.id, "");
    return { node: leafToNode(only, typeOf), rowPaths };
  }

  const children = rows.map((row, i): ConditionNode => {
    const base = `${draft.mode}[${i}]`;
    rowPaths.set(row.id, base);
    if (row.kind !== "group") return leafToNode(row, typeOf);
    const leaves = row.children.map((leaf, j) => {
      rowPaths.set(leaf.id, `${base}.${row.mode}[${j}]`);
      return leafToNode(leaf, typeOf);
    });
    return row.mode === "all" ? { all: leaves } : { any: leaves };
  });
  return {
    node: draft.mode === "all" ? { all: children } : { any: children },
    rowPaths,
  };
};

/** Number of leaves in a draft; the backend allows at most 20. */
export const countDraftLeaves = (draft: ConditionDraft): number =>
  draft.rows.reduce(
    (sum, row) => sum + (row.kind === "group" ? row.children.length : 1),
    0
  );

export const MAX_CONDITION_LEAVES = 20;
