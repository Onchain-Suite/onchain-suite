import type {
  ContactFieldType,
  FieldChangedTriggerData,
  FieldTriggerOp,
} from "@/automation/contracts";
import {
  type FieldTriggerChoice,
  fieldTriggerChoices,
} from "@/automation/utils/data-steps/field-trigger-choices";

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

export const asOp = (value: unknown): FieldTriggerOp | null =>
  typeof value === "string" &&
  (ALL_OPS as readonly string[]).includes(value.trim().toLowerCase())
    ? (value.trim().toLowerCase() as FieldTriggerOp)
    : null;

const isTrue = (v: unknown) => v === true || v === "true";
const isFalse = (v: unknown) => v === false || v === "false";

export interface ReadFieldTriggerChoiceParams {
  op?: unknown;
  value?: unknown;
}

/**
 * The choice a stored config reads as, or null when the field's type does
 * not offer it (the type changed, or the op is unknown). The panel then shows
 * nothing picked rather than a choice the trigger is not.
 */
export const readFieldTriggerChoice = (
  data: ReadFieldTriggerChoiceParams,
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
  current: ReadFieldTriggerChoiceParams,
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
