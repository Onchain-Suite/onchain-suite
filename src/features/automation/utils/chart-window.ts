/**
 * The "spike window": a run of days picked on the per-day chart, as the
 * [from, to) instants the entries list, facets and email-type panel take.
 * The chart's buckets are UTC days keyed `YYYY-MM-DD` (onchain-backend
 * `stats/time-series/flow-timeseries.ts`), so windows are whole UTC days.
 */

const DAY_MS = 86_400_000;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

export interface DayWindow {
  /** ISO, inclusive. */
  from: string;
  /** ISO, exclusive: midnight after the last selected day. */
  to: string;
}

/** Midnight UTC of a `YYYY-MM-DD` bucket key, or null for anything else. */
export const dayStart = (day: unknown): Date | null => {
  if (typeof day !== "string" || !DAY_KEY.test(day)) return null;
  const date = new Date(`${day}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** The window covering both days, whichever order they were picked in. */
export const windowFromDays = (a: unknown, b: unknown): DayWindow | null => {
  const start = dayStart(a);
  const end = dayStart(b);
  if (!start || !end) return null;
  const [lo, hi] = start <= end ? [start, end] : [end, start];
  return {
    from: lo.toISOString(),
    to: new Date(hi.getTime() + DAY_MS).toISOString(),
  };
};

/**
 * The window between two chart indices (a drag), or one index (a click).
 * Null when either index is off the data or not a day bucket.
 */
export const windowFromIndices = (
  data: readonly { date: string }[],
  startIndex: number | null,
  endIndex: number | null = startIndex
): DayWindow | null => {
  if (startIndex === null || endIndex === null) return null;
  const a = data[startIndex];
  const b = data[endIndex];
  if (!a || !b) return null;
  return windowFromDays(a.date, b.date);
};

/** A Recharts active index (number, numeric string, or nothing) as a number. */
export const chartIndex = (value: unknown): number | null => {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isInteger(n) && n >= 0 ? n : null;
};

export interface IsDayInWindowParams {
  from: string | null;
  to: string | null;
}

/** True when the day bucket falls inside [from, to). */
export const isDayInWindow = (
  day: unknown,
  window: IsDayInWindowParams
): boolean => {
  const start = dayStart(day);
  if (!start) return false;
  const t = start.getTime();
  const from = window.from ? Date.parse(window.from) : -Infinity;
  const to = window.to ? Date.parse(window.to) : Infinity;
  return t >= from && t < to;
};

/**
 * First and last chart day inside the window, for shading it. Null when no
 * plotted day falls inside (a window typed outside the chart's date range).
 */
export const windowDayRange = (
  data: readonly { date: string }[],
  window: IsDayInWindowParams
): { first: string; last: string } | null => {
  if (!window.from && !window.to) return null;
  const inside = data.filter((d) => isDayInWindow(d.date, window));
  if (inside.length === 0) return null;
  return { first: inside[0].date, last: inside[inside.length - 1].date };
};

/**
 * "3–5 Dec", "4 Dec", "30 Nov – 2 Dec" in the viewer's locale. The end shown
 * is the last day included, one day before the exclusive `to`. An open end
 * reads "From 3 Dec" / "Until 5 Dec".
 */
export const formatWindowLabel = (
  window: IsDayInWindowParams,
  locale?: string
): string => {
  const from = window.from ? new Date(window.from) : null;
  const to = window.to ? new Date(Date.parse(window.to) - 1) : null;
  const valid = (d: Date | null): d is Date =>
    d !== null && !Number.isNaN(d.getTime());
  const now = new Date();
  const crossesYear =
    (valid(from) && from.getUTCFullYear() !== now.getUTCFullYear()) ||
    (valid(to) && to.getUTCFullYear() !== now.getUTCFullYear());
  const fmt = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    ...(crossesYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
  if (valid(from) && valid(to)) {
    if (to < from) return fmt.format(from);
    return fmt.formatRange(from, to);
  }
  if (valid(from)) return `From ${fmt.format(from)}`;
  if (valid(to)) return `Until ${fmt.format(to)}`;
  return "";
};

/** A local calendar date (from a date picker) as that day's UTC midnight. */
export const pickedDayToIso = (date: Date): string =>
  new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  ).toISOString();

/** A UTC-midnight instant as the local Date a date picker should show. */
export const isoToPickedDay = (iso: string | null): Date | undefined => {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};

/** The exclusive `to` for an inclusive last day picked in a date picker. */
export const pickedLastDayToIso = (date: Date): string =>
  new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) + DAY_MS
  ).toISOString();

/** The inclusive last day a date picker shows for an exclusive `to`. */
export const isoToPickedLastDay = (iso: string | null): Date | undefined => {
  if (!iso) return undefined;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return undefined;
  return isoToPickedDay(new Date(t - DAY_MS).toISOString());
};
