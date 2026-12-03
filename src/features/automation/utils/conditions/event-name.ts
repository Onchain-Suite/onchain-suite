/*
 * A custom event name as the backend accepts it: 1-64 characters of
 * `[a-zA-Z0-9_.:-]`, compared case-insensitively (it lower-cases on parse).
 *
 * The pickers suggest names the workspace has sent in the last 30 days, but a
 * journey is often built BEFORE the app sends its first event: "wait for
 * passport_completed" has to be typeable on day one. So a name the catalog
 * has never seen is accepted, marked "Not received yet", and only a name the
 * backend would reject is refused.
 */

export const EVENT_NAME_PATTERN = /^[a-zA-Z0-9_.:-]{1,64}$/;

/** What is stored: trimmed and lower-cased, as the backend compares it. */
export const normalizeEventName = (raw: string): string =>
  raw.trim().toLowerCase();

export type EventNameStatus =
  /** Nothing typed. */
  | "empty"
  /** The backend would reject it (`EVENT_NAME_MISSING` / invalid). */
  | "invalid"
  /** The workspace has sent it, or it is a built-in event. */
  | "known"
  /** Valid, but not seen yet: fine to save, worth saying so. */
  | "not_received";

export const eventNameStatus = (
  name: string,
  known: readonly string[]
): EventNameStatus => {
  const value = normalizeEventName(name);
  if (value === "") return "empty";
  if (!EVENT_NAME_PATTERN.test(value)) return "invalid";
  return known.some((k) => normalizeEventName(k) === value)
    ? "known"
    : "not_received";
};
