/**
 * Contact fields (v2.5 "client data on the contact", pinned 2026-12-01).
 * An org defines its own typed fields (`points`, `passport_status`, ...) and
 * every contact carries a value per key. All routes are under `/api/v1`,
 * session auth; reads are VIEWER+, writes ADMIN+. Bodies may arrive inside
 * the `{ success, data }` envelope; the service unwraps it.
 */

export type ContactFieldType = "text" | "number" | "boolean" | "date" | "enum";

/**
 * A stored value. `date` values travel as an ISO date string
 * (`YYYY-MM-DD`, a full ISO timestamp is also accepted on read); `enum`
 * values are one of the definition's `options`.
 */
export type ContactFieldValue = string | number | boolean | null;

/** One definition from `GET /contact-fields`. */
export interface ContactFieldDefinition {
  id: string;
  /** Immutable after create. Matches `^[a-z][a-z0-9_]{0,63}$`. */
  key: string;
  label: string;
  type: ContactFieldType;
  /** Allowed values for `enum`; empty for every other type. */
  options: string[];
  defaultValue: ContactFieldValue;
  description: string | null;
  /** Adds a column for this field to the contacts table. */
  showInTable: boolean;
  /** 0-based order; the list arrives sorted by it. */
  position: number;
  createdAt: string;
  updatedAt: string;
}

/** `GET /contact-fields` and `PUT /contact-fields/order`. */
export interface ContactFieldList {
  fields: ContactFieldDefinition[];
}

/** `POST /contact-fields` body. */
export interface CreateContactFieldInput {
  key: string;
  label: string;
  type: ContactFieldType;
  options?: string[];
  defaultValue?: ContactFieldValue;
  description?: string | null;
  showInTable?: boolean;
}

/** `PATCH /contact-fields/:id` body. The key cannot change. */
export interface UpdateContactFieldInput {
  label?: string;
  options?: string[];
  defaultValue?: ContactFieldValue;
  description?: string | null;
  showInTable?: boolean;
  position?: number;
  type?: ContactFieldType;
}

/** `PUT /contact-fields/order` body: every field id, in the new order. */
export interface ReorderContactFieldsInput {
  ids: string[];
}

/** Values keyed by field key. `include=fields` rows have defaults applied. */
export type ContactFieldValues = Record<string, ContactFieldValue>;

/** `PATCH /audience/profiles/:id/fields` body. `null` clears a value. */
export interface UpdateProfileFieldsInput {
  fields: ContactFieldValues;
}

/** `PATCH /audience/profiles/:id/fields` response. */
export interface UpdateProfileFieldsResult {
  /** Every field value on the contact after the write, defaults applied. */
  fields: ContactFieldValues;
  /** Keys whose stored value actually changed. */
  changed: string[];
}

/**
 * Domain error codes. 400: RESERVED (key collides with a built-in contact
 * property), INVALID (key fails the pattern), LIMIT_REACHED (org is at its
 * field cap), DEFAULT_INVALID (default does not fit the type), VALUE_INVALID
 * (a contact value does not fit). 409: KEY_EXISTS, TYPE_CHANGE_CONFLICT
 * (carries `count`, the contacts whose values cannot take the new type).
 */
export type ContactFieldErrorCode =
  | "FIELD_KEY_RESERVED"
  | "FIELD_KEY_INVALID"
  | "FIELD_LIMIT_REACHED"
  | "FIELD_DEFAULT_INVALID"
  | "FIELD_KEY_EXISTS"
  | "FIELD_TYPE_CHANGE_CONFLICT"
  | "FIELD_VALUE_INVALID";

/** One entry of a 400 `FIELD_VALUE_INVALID`. */
export interface ContactFieldValueError {
  key: string;
  reason: string;
}
