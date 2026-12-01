/*
 * A custom event name as the backend accepts it. `POST /events` takes
 * `^[a-zA-Z0-9_.:-]{1,64}$` and lower-cases the name, and condition rules
 * lower-case the event they match on, so a name typed here is checked against
 * the same rule and stored lower-case: what the user sees is what matches.
 */

export const EVENT_NAME_PATTERN = /^[a-zA-Z0-9_.:-]{1,64}$/;

export const EVENT_NAME_RULE =
  "Use letters, numbers, _ . : or -, up to 64 characters.";

export type EventNameCheck =
  { ok: true; name: string } | { ok: false; name: string; error: string };

/** A typed name, normalised; an empty name is allowed (no event chosen yet). */
export const checkEventName = (raw: string): EventNameCheck => {
  const name = raw.trim().toLowerCase();
  if (name.length === 0 || EVENT_NAME_PATTERN.test(name)) {
    return { ok: true, name };
  }
  return { ok: false, name, error: EVENT_NAME_RULE };
};
