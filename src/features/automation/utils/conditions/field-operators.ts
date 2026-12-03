import type {
  EventWhereOp,
  FieldOp,
} from "@/features/automation/contracts/conditions";
import type { ContactFieldType } from "@/features/automation/contracts/contact-fields";

/*
 * Which operators a field offers, by its declared type. The backend compares
 * typed (`gt` as numbers, `before` as instants, `is_true` as booleans), so an
 * operator that does not fit the type is not an advanced option, it is a rule
 * that can never match. Offering only the ones that fit is the validation.
 */

const OPS_BY_TYPE: Record<ContactFieldType, readonly FieldOp[]> = {
  text: ["eq", "neq", "contains", "in", "not_in", "exists", "not_exists"],
  number: ["eq", "neq", "gt", "gte", "lt", "lte"],
  boolean: ["is_true", "is_false"],
  enum: ["eq", "in"],
  date: ["before", "after"],
};

export const FIELD_OP_LABELS: Record<FieldOp, string> = {
  eq: "is",
  neq: "is not",
  gt: "is more than",
  gte: "is at least",
  lt: "is less than",
  lte: "is at most",
  in: "is one of",
  not_in: "is none of",
  contains: "contains",
  exists: "is set",
  not_exists: "is not set",
  is_true: "is true",
  is_false: "is false",
  before: "is before",
  after: "is after",
};

/**
 * The operators for a field type. A key with no definition (deleted, or set
 * by an import) is compared as text, so it gets the text operators.
 */
export const operatorsForFieldType = (
  type: ContactFieldType | undefined
): readonly FieldOp[] => OPS_BY_TYPE[type ?? "text"];

/** Keep `op` if the type allows it, else fall back to the type's first one. */
export const coerceFieldOp = (
  op: FieldOp,
  type: ContactFieldType | undefined
): FieldOp => {
  const allowed = operatorsForFieldType(type);
  return allowed.includes(op) ? op : allowed[0];
};

const VALUELESS_FIELD_OPS: ReadonlySet<FieldOp> = new Set([
  "exists",
  "not_exists",
  "is_true",
  "is_false",
]);

export const isValuelessFieldOp = (op: FieldOp): boolean =>
  VALUELESS_FIELD_OPS.has(op);

export const isListFieldOp = (op: FieldOp): boolean =>
  op === "in" || op === "not_in";

export const isNumericOp = (op: FieldOp | EventWhereOp): boolean =>
  op === "gt" || op === "gte" || op === "lt" || op === "lte";

/** What control the value needs, so the editor never guesses. */
export type FieldValueInput =
  "none" | "text" | "number" | "date" | "option" | "options" | "list";

export const fieldValueInput = (
  type: ContactFieldType | undefined,
  op: FieldOp
): FieldValueInput => {
  if (isValuelessFieldOp(op)) return "none";
  if (type === "enum") return isListFieldOp(op) ? "options" : "option";
  if (isListFieldOp(op)) return "list";
  if (op === "before" || op === "after" || type === "date") return "date";
  if (isNumericOp(op) || type === "number") return "number";
  return "text";
};

export const WHERE_OP_LABELS: Record<EventWhereOp, string> = {
  eq: "is",
  neq: "is not",
  in: "is one of",
  any_of: "has any of",
  contains: "contains",
  exists: "is set",
  gt: "is more than",
  gte: "is at least",
  lt: "is less than",
  lte: "is at most",
};

export const WHERE_OPS: readonly EventWhereOp[] = [
  "eq",
  "neq",
  "contains",
  "in",
  "any_of",
  "exists",
  "gt",
  "gte",
  "lt",
  "lte",
];

export const isListWhereOp = (op: EventWhereOp): boolean =>
  op === "in" || op === "any_of";
