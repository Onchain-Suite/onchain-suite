import type { BuilderSchemaField } from "@/automation/utils/builder-schema";

/** Which control a backend schema field is drawn as. */
export type SchemaFieldKind =
  "select" | "toggle" | "json" | "multiline" | "input";

const SELECT_TYPES = new Set(["select", "enum"]);
const TOGGLE_TYPES = new Set(["boolean", "toggle"]);
const JSON_TYPES = new Set(["object", "array", "json"]);
const MULTILINE_TYPES = new Set(["textarea", "multiline", "long_text"]);
const NUMERIC_TYPES = new Set(["number", "integer"]);

/** The label, with a star on a required field. */
export const schemaFieldLabel = (f: BuilderSchemaField): string =>
  `${f.label}${f.required ? " *" : ""}`;

/** The control a field is drawn as. Options win over the declared type. */
export function schemaFieldKind(f: BuilderSchemaField): SchemaFieldKind {
  if (f.options.length > 0 || SELECT_TYPES.has(f.type)) return "select";
  if (TOGGLE_TYPES.has(f.type)) return "toggle";
  if (JSON_TYPES.has(f.type)) return "json";
  if (MULTILINE_TYPES.has(f.type)) return "multiline";
  return "input";
}

/** The HTML input type for a plain field. */
export const schemaInputType = (f: BuilderSchemaField): string => {
  if (NUMERIC_TYPES.has(f.type)) return "number";
  return f.type === "date" ? "date" : "text";
};

/** What typing into a plain field stores: numbers as numbers, a blank number as "". */
export function coerceSchemaInput(
  f: BuilderSchemaField,
  raw: string
): string | number {
  if (!NUMERIC_TYPES.has(f.type)) return raw;
  return raw === "" ? "" : Number(raw);
}

/** A plain input's displayed value: unknown (undefined or null) is empty, a real 0 stays "0". */
export const schemaInputValue = (value: unknown): string =>
  value === undefined || value === null ? "" : String(value);

/** The JSON text to show: the draft while one exists, else the stored value pretty-printed. */
export const jsonFieldText = (draft: string | null, value: unknown): string =>
  draft ?? (value === undefined ? "" : JSON.stringify(value, null, 2));

/** True when non-blank text does not parse as JSON. */
export function isInvalidJson(text: string): boolean {
  if (!text.trim()) return false;
  try {
    JSON.parse(text);
    return false;
  } catch {
    return true;
  }
}

/** The result of typing into a JSON field: a value to store, or nothing yet. */
export type JsonInput = { apply: true; value: unknown } | { apply: false };

/** Blank clears to an empty array or object; valid JSON applies; a half-written one waits. */
export function parseJsonInput(
  text: string,
  type: BuilderSchemaField["type"]
): JsonInput {
  if (!text.trim()) {
    return { apply: true, value: type === "array" ? [] : {} };
  }
  try {
    return { apply: true, value: JSON.parse(text) };
  } catch {
    return { apply: false };
  }
}
