import type {
  GooglePickerNamespace,
  GooglePickerResponse,
} from "../types/google-picker";

/** The Picker's constant names, as its documented string values, so a
 *  response can be read without the library loaded (tests, server). */
export type PickerKeys = Pick<
  GooglePickerNamespace,
  "Response" | "Action" | "Document"
>;

export const PICKER_KEYS: PickerKeys = {
  Response: { ACTION: "action", DOCUMENTS: "docs" },
  Action: { PICKED: "picked", CANCEL: "cancel" },
  Document: { ID: "id", NAME: "name" },
};

export type PickerOutcome =
  { kind: "picked"; id: string; name: string | null } | { kind: "cancel" };

const str = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v.trim() : null;

/**
 * What a Picker callback means: the first sheet picked, the dialog closed, or
 * null for the in-between calls (it also calls back when it has loaded).
 * A pick with no usable id reads as a cancel, so the UI never saves nothing.
 */
export function readPickerResponse(
  data: GooglePickerResponse,
  keys: PickerKeys = PICKER_KEYS
): PickerOutcome | null {
  const action = data[keys.Response.ACTION];
  if (action === keys.Action.CANCEL) return { kind: "cancel" };
  if (action !== keys.Action.PICKED) return null;
  const docs = data[keys.Response.DOCUMENTS];
  const first: unknown = Array.isArray(docs) ? docs[0] : null;
  if (!first || typeof first !== "object") return { kind: "cancel" };
  const doc = first as Record<string, unknown>;
  const id = str(doc[keys.Document.ID]);
  if (!id) return { kind: "cancel" };
  return { kind: "picked", id, name: str(doc[keys.Document.NAME]) };
}
