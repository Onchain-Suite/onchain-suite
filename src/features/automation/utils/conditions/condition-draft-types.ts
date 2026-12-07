import type {
  ContactCondition,
  ContactFieldType,
  EventOp,
  EventWhereOp,
  FieldOp,
} from "@/automation/contracts";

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
