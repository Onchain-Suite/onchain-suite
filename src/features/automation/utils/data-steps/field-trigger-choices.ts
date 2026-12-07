import type { ContactFieldType, FieldTriggerOp } from "@/automation/contracts";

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
