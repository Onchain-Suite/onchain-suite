import type { AudienceHealthFactor } from "../audience.service";

/*
 * How one health signal reads in the contact's Health card. The card printed
 * `String(value)`, but the backend sends `points` / `max`, not `value`, so
 * every row read "undefined". A row with nothing to show says so instead.
 */

export const NO_HEALTH_DATA = "No data";

const finite = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n);

/** "14 / 40", a signed legacy value ("+3"), or "No data". */
export const formatHealthFactorValue = (f: AudienceHealthFactor): string => {
  if (finite(f.points) && finite(f.max)) return `${f.points} / ${f.max}`;
  if (finite(f.points)) return String(f.points);
  if (finite(f.value)) return `${f.value > 0 ? "+" : ""}${f.value}`;
  if (typeof f.value === "string" && f.value.trim() !== "") return f.value;
  return NO_HEALTH_DATA;
};

/** Low when the signal scored nothing, or a legacy value went negative. */
export const healthFactorIsLow = (f: AudienceHealthFactor): boolean =>
  (finite(f.points) && f.points <= 0 && finite(f.max) && f.max > 0) ||
  (finite(f.value) && f.value < 0);

/** Biggest signals first: by `max` (current shape), else `|weight|`. */
export const healthFactorRank = (f: AudienceHealthFactor): number =>
  finite(f.max) ? f.max : finite(f.weight) ? Math.abs(f.weight) : 0;
