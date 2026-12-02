import type { ContactFieldType } from "@/features/automation/contracts/contact-fields";
import type {
  FieldChangedTriggerData,
  FieldTriggerOp,
} from "@/features/automation/contracts/data-steps";

/*
 * The "Contact field changes" trigger as the panel edits it. The backend
 * speaks in transitions (`crossed_above`, `became`, …); the panel speaks in
 * choices that fit the field's type ("crosses above", "becomes true"). Two
 * choices can share one op: "becomes true" and "becomes false" are both
 * `became`, with a different value. This module is the only place the two
 * meet, so the panel never guesses what a choice saves.
 */

/** What a choice needs typed in after it. */
export type FieldTriggerValueInput =
  "none" | "number" | "text" | "option" | "options";

export interface FieldTriggerChoice {
  id: string;
  label: string;
  op: FieldTriggerOp;
  /** Fixed value the choice saves (booleans); the user types nothing. */
  fixed?: boolean;
  input: FieldTriggerValueInput;
}

const GETS_A_VALUE: FieldTriggerChoice = {
  id: "became_set",
  label: "gets a value",
  op: "became_set",
  input: "none",
};
const IS_CLEARED: FieldTriggerChoice = {
  id: "became_unset",
  label: "is cleared",
  op: "became_unset",
  input: "none",
};
const CHANGES: FieldTriggerChoice = {
  id: "changed",
  label: "changes",
  op: "changed",
  input: "none",
};
const ANY_TYPE: FieldTriggerChoice[] = [GETS_A_VALUE, IS_CLEARED, CHANGES];

const CHOICES_BY_TYPE: Record<ContactFieldType, FieldTriggerChoice[]> = {
  number: [
    {
      id: "crossed_above",
      label: "crosses above",
      op: "crossed_above",
      input: "number",
    },
    {
      id: "crossed_below",
      label: "crosses below",
      op: "crossed_below",
      input: "number",
    },
    { id: "increased", label: "increases", op: "increased", input: "none" },
    { id: "decreased", label: "decreases", op: "decreased", input: "none" },
    ...ANY_TYPE,
  ],
  enum: [
    { id: "became", label: "becomes", op: "became", input: "option" },
    {
      id: "became_not",
      label: "stops being",
      op: "became_not",
      input: "option",
    },
    { id: "in", label: "is set to one of", op: "in", input: "options" },
    ...ANY_TYPE,
  ],
  boolean: [
    {
      id: "became_true",
      label: "becomes true",
      op: "became",
      fixed: true,
      input: "none",
    },
    {
      id: "became_false",
      label: "becomes false",
      op: "became",
      fixed: false,
      input: "none",
    },
    ...ANY_TYPE,
  ],
  text: [
    { id: "became", label: "becomes", op: "became", input: "text" },
    { id: "became_not", label: "stops being", op: "became_not", input: "text" },
    ...ANY_TYPE,
  ],
  date: ANY_TYPE,
};

/**
 * The choices a field offers. A key with no definition (deleted, or written
 * by an import) is compared as text by the backend, so it gets text choices.
 */
export const fieldTriggerChoices = (
  type: ContactFieldType | undefined
): FieldTriggerChoice[] => CHOICES_BY_TYPE[type ?? "text"];

const ALL_OPS: readonly FieldTriggerOp[] = [
  "changed",
  "crossed_above",
  "crossed_below",
  "became",
  "became_not",
  "in",
  "became_set",
  "became_unset",
  "increased",
  "decreased",
];

const asOp = (value: unknown): FieldTriggerOp | null =>
  typeof value === "string" &&
  (ALL_OPS as readonly string[]).includes(value.trim().toLowerCase())
    ? (value.trim().toLowerCase() as FieldTriggerOp)
    : null;

const isTrue = (v: unknown) => v === true || v === "true";
const isFalse = (v: unknown) => v === false || v === "false";

/**
 * The choice a stored config reads as, or null when the field's type does
 * not offer it (the type changed, or the op is unknown). The panel then shows
 * nothing picked rather than a choice the trigger is not.
 */
export const readFieldTriggerChoice = (
  data: { op?: unknown; value?: unknown },
  type: ContactFieldType | undefined
): FieldTriggerChoice | null => {
  const op = asOp(data.op);
  if (!op) return null;
  const choices = fieldTriggerChoices(type);
  if (type === "boolean" && op === "became") {
    const id = isTrue(data.value)
      ? "became_true"
      : isFalse(data.value)
        ? "became_false"
        : "";
    return choices.find((c) => c.id === id) ?? null;
  }
  return choices.find((c) => c.op === op) ?? null;
};

/** The value to keep when switching choice: only if it still fits. */
const carryValue = (
  from: FieldTriggerChoice | null,
  to: FieldTriggerChoice,
  value: unknown
): FieldChangedTriggerData["value"] | undefined => {
  if (to.fixed !== undefined) return to.fixed;
  if (to.input === "none" || from?.input !== to.input) return undefined;
  return value as FieldChangedTriggerData["value"];
};

/**
 * What picking a choice saves on the node. `value` is always written (as
 * undefined when the choice takes none) so a stale threshold never rides
 * along on a "changes" trigger.
 */
export const writeFieldTriggerChoice = (
  current: { op?: unknown; value?: unknown },
  type: ContactFieldType | undefined,
  choiceId: string
): Pick<FieldChangedTriggerData, "op" | "value"> | null => {
  const to = fieldTriggerChoices(type).find((c) => c.id === choiceId);
  if (!to) return null;
  const from = readFieldTriggerChoice(current, type);
  return { op: to.op, value: carryValue(from, to, current.value) };
};

/**
 * A typed threshold: a number when the text is one, else the trimmed text
 * so the backend names it (`FIELD_TRIGGER_VALUE_INVALID`) instead of the
 * panel dropping what was typed. Empty is "no value".
 */
export const parseTriggerNumber = (
  text: string
): number | string | undefined => {
  const trimmed = text.trim();
  if (trimmed === "") return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : trimmed;
};

const formatValue = (value: unknown): string => {
  if (typeof value === "number") return value.toLocaleString("en-US");
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "string") {
    const n = Number(value);
    return value.trim() !== "" && Number.isFinite(n)
      ? n.toLocaleString("en-US")
      : value.trim();
  }
  return "";
};

/** The verb phrase for a stored config ("crosses above 1,000"). */
const phrase = (op: FieldTriggerOp, value: unknown): string => {
  const v = formatValue(value);
  switch (op) {
    case "crossed_above":
      return v ? `crosses above ${v}` : "crosses above…";
    case "crossed_below":
      return v ? `crosses below ${v}` : "crosses below…";
    case "became":
      return v ? `becomes ${v}` : "becomes…";
    case "became_not":
      return v ? `stops being ${v}` : "stops being…";
    case "in": {
      const list = Array.isArray(value)
        ? value.map(formatValue).filter(Boolean)
        : [];
      return list.length
        ? `is set to one of ${list.join(", ")}`
        : "is set to one of…";
    }
    case "became_set":
      return "gets a value";
    case "became_unset":
      return "is cleared";
    case "increased":
      return "increases";
    case "decreased":
      return "decreases";
    case "changed":
      return "changes";
  }
};

/**
 * One line for the node: "When points crosses above 1,000". "" when no field
 * is picked yet, so the card shows what is missing instead.
 */
export const fieldTriggerSummary = (
  data: { key?: unknown; op?: unknown; value?: unknown },
  fieldLabel?: string
): string => {
  const key = typeof data.key === "string" ? data.key.trim() : "";
  if (!key) return "";
  const op = asOp(data.op) ?? "changed";
  const name = fieldLabel?.trim() ? fieldLabel.trim() : key;
  return `When ${name} ${phrase(op, data.value)}`;
};

const NEEDS_VALUE: ReadonlySet<FieldTriggerOp> = new Set([
  "crossed_above",
  "crossed_below",
  "became",
  "became_not",
  "in",
]);

/** What the trigger still needs before it can publish, in the backend's codes. */
export const fieldTriggerSetupIssue = (data: {
  key?: unknown;
  op?: unknown;
  value?: unknown;
}): { code: string; message: string } | null => {
  const key = typeof data.key === "string" ? data.key.trim() : "";
  if (!key) {
    return { code: "FIELD_TRIGGER_KEY_MISSING", message: "Needs a field" };
  }
  const op = asOp(data.op);
  if (!op) {
    return { code: "FIELD_TRIGGER_OP_UNKNOWN", message: "Needs a change" };
  }
  const empty =
    data.value === undefined ||
    data.value === null ||
    data.value === "" ||
    (Array.isArray(data.value) && data.value.length === 0);
  if (NEEDS_VALUE.has(op) && empty) {
    return { code: "FIELD_TRIGGER_VALUE_MISSING", message: "Needs a value" };
  }
  return null;
};

/**
 * Triggers on the contact's own data that have a panel of their own instead
 * of the generic schema form: "Contact field changes" and "Custom event".
 */
export const DATA_TRIGGER_TYPES: ReadonlySet<string> = new Set([
  "field_changed",
  "custom_event",
]);
