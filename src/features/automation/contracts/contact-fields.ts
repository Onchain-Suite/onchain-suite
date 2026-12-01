/**
 * `GET /contact-fields`: the org's defined contact fields and their types
 * (engineer A's contact-fields module). Older backends do not have the route
 * and answer 404; the builder then hides field conditions instead of offering
 * keys it cannot list.
 */

export type ContactFieldType = "text" | "number" | "boolean" | "date" | "enum";

export interface ContactFieldOption {
  value: string;
  label: string;
}

/** One field, normalised by the service. */
export interface ContactFieldDefinition {
  key: string;
  label: string;
  type: ContactFieldType;
  /** Only meaningful for `enum`; empty otherwise. */
  options: ContactFieldOption[];
}

/**
 * The raw response. `options` is not pinned down yet, so both a list of
 * strings and a list of `{ value, label }` are accepted.
 */
export interface ContactFieldsResponseWire {
  fields: {
    key: string;
    label?: string | null;
    type: string;
    options?: (string | { value: string; label?: string | null })[] | null;
  }[];
}
