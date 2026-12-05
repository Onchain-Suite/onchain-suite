import { isJsonObject } from "@/lib/utils";

const TRUE_WORDS = [
  "true",
  "1",
  "yes",
  "enabled",
  "active",
  "verified",
  "default",
];
const FALSE_WORDS = [
  "false",
  "0",
  "no",
  "disabled",
  "inactive",
  "pending",
  "failed",
];

/** Unwrap a `{ data }` envelope, falling back to the payload itself. */
export const unwrapData = (payload: unknown): unknown => {
  if (isJsonObject(payload) && "data" in payload) {
    return payload.data ?? payload;
  }
  return payload;
};

/** Coerce a list response (bare array, `{ items }` or `{ data }`) to an array. */
export const toArray = (payload: unknown): unknown[] => {
  const root = unwrapData(payload);
  if (Array.isArray(root)) return root;
  if (isJsonObject(root) && Array.isArray(root.items)) return root.items;
  if (isJsonObject(root) && Array.isArray(root.data)) return root.data;
  return [];
};

/** The first non-blank string among `values`, trimmed. */
export const pickString = (...values: unknown[]): string | undefined => {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return undefined;
};

/** The first value that reads as a boolean (true/false, 1/0, known words). */
export const pickBooleanLike = (...values: unknown[]): boolean | undefined => {
  for (const value of values) {
    if (typeof value === "boolean") return value;
    if (typeof value === "number") {
      if (value === 1) return true;
      if (value === 0) return false;
    }
    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();
      if (TRUE_WORDS.includes(normalized)) return true;
      if (FALSE_WORDS.includes(normalized)) return false;
    }
  }
  return undefined;
};
