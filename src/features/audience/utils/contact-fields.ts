import type {
  ContactFieldDefinition,
  ContactFieldType,
  ContactFieldValue,
  ContactFieldValues,
} from "../contracts/contact-fields";

/** Pure helpers for contact fields: keys, display, and input coercion. */

/** Mirrors the backend key rule; the server stays the authority. */
export const FIELD_KEY_PATTERN = /^[a-z][a-z0-9_]{0,63}$/;
const KEY_MAX = 64;

export const isValidFieldKey = (key: string): boolean =>
  FIELD_KEY_PATTERN.test(key);

/**
 * A key suggestion for a label: "Passport status" → "passport_status".
 * Accents are folded, anything else becomes `_`, and a label that starts
 * with a digit gets a `field_` prefix so the key still starts with a letter.
 * Returns "" when the label has nothing usable.
 */
export const suggestFieldKey = (label: string): string => {
  const base = label
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (base.length === 0) return "";
  const prefixed = /^[a-z]/.test(base) ? base : `field_${base}`;
  return prefixed.slice(0, KEY_MAX).replace(/_+$/, "");
};

/** Enum options typed as one comma- or newline-separated string. */
export const parseFieldOptions = (text: string): string[] => {
  const seen = new Set<string>();
  for (const part of text.split(/[,\n]/)) {
    const option = part.trim();
    if (option.length > 0) seen.add(option);
  }
  return Array.from(seen);
};

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Read a stored date. A bare `YYYY-MM-DD` is a calendar day, so it is built
 * in local time (parsing it as UTC shifts it a day west of Greenwich).
 */
export const parseFieldDate = (value: string): Date | null => {
  const m = DATE_ONLY.exec(value);
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : new Date(t);
};

/** A local calendar day as the `YYYY-MM-DD` the backend stores. */
export const toFieldDate = (d: Date): string => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const numberFormat = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 6,
});
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

/** How one value renders. `empty` is the muted dash. */
export type FieldDisplay =
  | { kind: "empty" }
  | { kind: "number"; text: string }
  | { kind: "chip"; text: string }
  | { kind: "text"; text: string };

const isEmpty = (v: ContactFieldValue | undefined): v is null | undefined =>
  v === null || v === undefined || (typeof v === "string" && v.trim() === "");

/**
 * Display for a value of a given type. A value whose shape does not match
 * its type (a string in a number field, from before a type change) is shown
 * as text rather than dropped, so nothing on the contact goes invisible.
 */
export const displayFieldValue = (
  type: ContactFieldType,
  value: ContactFieldValue | undefined
): FieldDisplay => {
  if (isEmpty(value)) return { kind: "empty" };
  switch (type) {
    case "number": {
      const n = typeof value === "number" ? value : Number(value);
      return Number.isFinite(n) && typeof value !== "boolean"
        ? { kind: "number", text: numberFormat.format(n) }
        : { kind: "text", text: String(value) };
    }
    case "boolean":
      if (typeof value === "boolean")
        return { kind: "text", text: value ? "Yes" : "No" };
      return { kind: "text", text: String(value) };
    case "date": {
      const d = typeof value === "string" ? parseFieldDate(value) : null;
      return d
        ? { kind: "text", text: dateFormat.format(d) }
        : { kind: "text", text: String(value) };
    }
    case "enum":
      return { kind: "chip", text: String(value) };
    default:
      return { kind: "text", text: String(value) };
  }
};

/**
 * What an input holds while it is being edited. Numbers stay strings until
 * saved so "1." and "-" can be typed; dates are `YYYY-MM-DD`; `""` and
 * `null` both mean "no value".
 */
export type FieldDraft = string | boolean | null;

/** The draft an input starts from for a stored value. */
export const draftFromValue = (
  type: ContactFieldType,
  value: ContactFieldValue | undefined
): FieldDraft => {
  if (value === null || value === undefined)
    return type === "boolean" ? null : "";
  if (type === "boolean") return typeof value === "boolean" ? value : null;
  if (type === "date" && typeof value === "string") {
    const d = parseFieldDate(value);
    return d ? toFieldDate(d) : value;
  }
  return String(value);
};

export type CoerceResult =
  { ok: true; value: ContactFieldValue } | { ok: false; reason: string };

/**
 * Turn a draft into the value the API takes, or say in plain words why it
 * cannot be one. Empty becomes `null` (clear the value).
 */
export const coerceFieldDraft = (
  def: Pick<ContactFieldDefinition, "type" | "options">,
  draft: FieldDraft
): CoerceResult => {
  if (draft === null) return { ok: true, value: null };
  if (typeof draft === "boolean") {
    return def.type === "boolean"
      ? { ok: true, value: draft }
      : { ok: false, reason: "Expected text, not Yes/No." };
  }
  const raw = draft.trim();
  if (raw.length === 0) return { ok: true, value: null };
  switch (def.type) {
    case "number": {
      // No separator stripping: "1,5" means 1.5 in half the world, and a
      // guess here would store the wrong number silently.
      const n = Number(raw);
      return Number.isFinite(n)
        ? { ok: true, value: n === 0 ? 0 : n }
        : { ok: false, reason: "Enter a number." };
    }
    case "boolean":
      if (raw === "true") return { ok: true, value: true };
      if (raw === "false") return { ok: true, value: false };
      return { ok: false, reason: "Choose Yes or No." };
    case "date":
      return DATE_ONLY.test(raw) && parseFieldDate(raw)
        ? { ok: true, value: raw }
        : { ok: false, reason: "Pick a date." };
    case "enum":
      return def.options.includes(raw)
        ? { ok: true, value: raw }
        : { ok: false, reason: "Choose one of the options." };
    default:
      return { ok: true, value: raw };
  }
};

/** Stored values compare equal (so an unchanged field is not re-sent). */
export const sameFieldValue = (
  a: ContactFieldValue | undefined,
  b: ContactFieldValue | undefined
): boolean => (a ?? null) === (b ?? null);

/**
 * A profile row's `fields` (`include=fields`), narrowed from the untyped row.
 * Anything that is not a scalar is dropped; an older backend sends no
 * `fields` at all and gets an empty map.
 */
export const readFieldValues = (raw: unknown): ContactFieldValues => {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return {};
  const out: ContactFieldValues = {};
  for (const [key, v] of Object.entries(raw)) {
    if (
      v === null ||
      typeof v === "string" ||
      typeof v === "boolean" ||
      (typeof v === "number" && Number.isFinite(v))
    )
      out[key] = v;
  }
  return out;
};

export const FIELD_TYPE_LABEL: Record<ContactFieldType, string> = {
  text: "Text",
  number: "Number",
  boolean: "Yes / No",
  date: "Date",
  enum: "Choice",
};
