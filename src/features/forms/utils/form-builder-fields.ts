import { isJsonObject } from "@/lib/utils";

import type { FormCaptureType } from "../forms.catalog";
import type {
  CaptureFieldSpec,
  CaptureFieldType,
  FormDisplaySettings,
  FormMeta,
} from "../forms.service";
import { writeDisplaySettings, writeFormMeta } from "../forms.service";
import type { NamedOption } from "../types/form-builder";
import { fieldsForStep } from "./steps";

const typeOf = (f: CaptureFieldSpec): CaptureFieldType => f.type ?? "text";

/** First free key `base`, `base_1`, `base_2`... */
export function uniqueKey(base: string, taken: Set<string>): string {
  let key = base;
  let n = 1;
  while (taken.has(key)) key = `${base}_${n++}`;
  return key;
}

/** The step a field lives on. Consent always sorts last (renders on the last step). */
export function fieldStepOf(f: CaptureFieldSpec): number {
  if (typeOf(f) === "consent") return Number.MAX_SAFE_INTEGER;
  return typeof f.step === "number" && f.step >= 1 ? Math.round(f.step) : 1;
}

/**
 * The fields shown for the step being edited: that step's body fields, plus
 * the consent field on the last step (it always lives on the last step, like
 * the live renderer).
 */
export function stepFieldsFor(
  fields: CaptureFieldSpec[],
  step: number,
  totalSteps: number
): CaptureFieldSpec[] {
  const consent = fields.find((f) => typeOf(f) === "consent");
  const body = fieldsForStep(
    fields.filter((f) => f !== consent),
    step
  );
  return step === totalSteps && consent ? [...body, consent] : body;
}

/**
 * Append a new field of `type`, or return null when the add isn't allowed
 * (lead forms only take email/text; wallet and consent are one-per-form).
 * The new field is always last in the returned list.
 */
export function appendField(
  fields: CaptureFieldSpec[],
  type: CaptureFieldType,
  defaultLabel: string,
  step: number,
  captureType: FormCaptureType
): CaptureFieldSpec[] | null {
  if (captureType === "lead" && type !== "email" && type !== "text") {
    return null;
  }
  if (
    (type === "wallet" || type === "consent") &&
    fields.some((f) => typeOf(f) === type)
  ) {
    return null;
  }
  const key = uniqueKey(type, new Set(fields.map((f) => f.key)));
  return [
    ...fields,
    {
      key,
      label: defaultLabel,
      type,
      required: type === "wallet" || type === "consent" || type === "email",
      // Consent always renders on the last step, so it carries no step.
      ...(type === "consent" ? {} : { step }),
    },
  ];
}

/**
 * Swap a field with its nearest neighbour in `dir` that shares its step, so a
 * move never jumps steps. Returns the same array when there is nothing to swap.
 */
export function moveFieldWithinStep(
  fields: CaptureFieldSpec[],
  key: string,
  dir: -1 | 1
): CaptureFieldSpec[] {
  const i = fields.findIndex((f) => f.key === key);
  if (i < 0) return fields;
  const mine = fieldStepOf(fields[i]);
  let j = i + dir;
  while (j >= 0 && j < fields.length && fieldStepOf(fields[j]) !== mine) {
    j += dir;
  }
  if (j < 0 || j >= fields.length) return fields;
  const next = [...fields];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

/** Normalise a list response (`[]`, `{ items }` or `{ data }`) to id/name pairs. */
export function normalizeNamed(raw: unknown): NamedOption[] {
  const arr = Array.isArray(raw)
    ? raw
    : isJsonObject(raw) && Array.isArray(raw.items)
      ? raw.items
      : isJsonObject(raw) && Array.isArray(raw.data)
        ? raw.data
        : [];
  return arr
    .map((e): NamedOption | null => {
      if (!isJsonObject(e)) return null;
      const id = typeof e.id === "string" ? e.id : null;
      const name =
        typeof e.name === "string"
          ? e.name
          : typeof e.title === "string"
            ? e.title
            : null;
      return id && name ? { id, name } : null;
    })
    .filter((x): x is NamedOption => x !== null);
}

export interface FormDraft {
  name: string;
  tag: string;
  status: string;
  origins: string;
  listId: string;
  fields: CaptureFieldSpec[];
  display: Required<FormDisplaySettings>;
  meta: FormMeta;
  totalSteps: number;
  /** The persisted settings blob the display/meta are merged into. */
  baseSettings: Record<string, unknown> | undefined;
}

/** The update payload for a staged draft. */
export function buildFormInput(draft: FormDraft) {
  return {
    name: draft.name.trim() || "Untitled form",
    tag: draft.tag.trim() || null,
    status: draft.status,
    zkEnabled: draft.meta.type === "identity",
    listId: draft.listId || null,
    fields: draft.fields.filter((f) => f.key.trim().length > 0),
    allowedOrigins: draft.origins
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean),
    settings: writeFormMeta(
      writeDisplaySettings(draft.baseSettings, draft.display),
      { ...draft.meta, steps: draft.totalSteps }
    ),
  };
}
