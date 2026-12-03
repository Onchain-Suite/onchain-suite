/**
 * `{{ person.<key> }}` merge tags: one per workspace contact field (v2.5).
 * The backend renders any `person.<key>` except `person.email` (the
 * recipient tags cover that). A contact with no value for the field would
 * leave the tag unresolved, which blocks a campaign send, so every inserted
 * tag carries a `| default:` fallback, blank unless the author types one.
 * The fallback is single-quoted on purpose: the HTML export escapes `"` to
 * `&quot;`, which the backend would print literally, and leaves `'` alone.
 */

export const PERSON_TAG_PREFIX = "person.";

/** A contact field key as the backend accepts it after `person.`. */
const PERSON_KEY = /^[a-z][a-z0-9_]{0,63}$/;

export interface PersonMergeTag {
  /** What the picker shows, e.g. "Points". */
  label: string;
  /** The tag path, e.g. `person.points`. */
  key: string;
  /** What goes inside the braces, default included. */
  token: string;
}

/** The tag for one contact field, or undefined for a key the backend refuses. */
export const personMergeTag = (
  fieldKey: string,
  label?: string
): PersonMergeTag | undefined => {
  if (!PERSON_KEY.test(fieldKey) || fieldKey === "email") return undefined;
  const key = `${PERSON_TAG_PREFIX}${fieldKey}`;
  return { label: label ?? key, key, token: `${key} | default: ''` };
};

/**
 * `{{ person.points }}` and `{{ person.points | default: "a few" }}`, in any
 * spacing. The key group is captured for the preview sample.
 */
const PERSON_TAG_RE =
  /\{\{\s*person\.([a-z][a-z0-9_]{0,63})\s*(?:\|[^}]*)?\}\}/g;

/**
 * Preview-only: show each contact-field tag as `[key]`, so the canvas reads
 * like a send instead of raw braces. `person.email` is left as typed, since
 * the backend will not fill it either.
 */
export const resolvePersonSampleTags = (text: string): string =>
  text.replace(PERSON_TAG_RE, (whole, key: string) =>
    key === "email" ? whole : `[${key}]`
  );
