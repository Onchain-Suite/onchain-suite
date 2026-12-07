import type {
  ConditionNode,
  ConditionValue,
  ContactCondition,
  ContactFieldType,
  EventCondition,
  EventWhere,
  FieldCondition,
} from "@/automation/contracts";
import type {
  ConditionDraft,
  EventLeafDraft,
  FieldLeafDraft,
  FieldTypeOf,
  LeafDraft,
  WhereDraft,
} from "@/automation/utils/conditions/condition-draft-types";
import {
  isListFieldOp,
  isListWhereOp,
  isNumericOp,
  isValuelessFieldOp,
} from "@/automation/utils/conditions/field-operators";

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
