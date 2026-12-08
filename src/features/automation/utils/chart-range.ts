import type { TimeSeriesRangeQuery } from "@/features/automation/automation.service";
import {
  CHART_RANGE_PRESET_DAYS,
  CHART_RANGE_PRESET_LABELS,
  CHART_RANGE_PRESET_PERIODS,
  type ChartRangePreset,
  DEFAULT_CHART_RANGE_PRESET,
  MAX_CHART_RANGE_DAYS,
} from "@/features/automation/constants/chart-range";
import { formatWindowLabel } from "@/features/automation/utils/chart-window";

/**
 * The date range one automation chart plots. Whole UTC days, both ends
 * included, the same contract as the backend's `from` / `to`
 * (onchain-backend `stats/time-series/day-range.ts`).
 */
export type ChartRange =
  | { kind: "preset"; preset: ChartRangePreset }
  | { kind: "custom"; from: string; to: string };

export interface ChartRangeUrlState {
  chartRange: ChartRangePreset | "custom";
  chartFrom: string | null;
  chartTo: string | null;
}

const DAY_MS = 86_400_000;
const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

export const DEFAULT_CHART_RANGE: ChartRange = {
  kind: "preset",
  preset: DEFAULT_CHART_RANGE_PRESET,
};

/** Midnight UTC of a strict, real `YYYY-MM-DD`, else null. */
export const parseDayKey = (raw: unknown): number | null => {
  if (typeof raw !== "string") return null;
  const m = DAY_KEY.exec(raw);
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  // Date.UTC rolls 2026-02-30 over to 2 March rather than refusing it.
  return new Date(t).toISOString().slice(0, 10) === raw ? t : null;
};

const keyOf = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Today as a UTC day key: the buckets are UTC days. */
export const todayKey = (now: Date = new Date()): string =>
  now.toISOString().slice(0, 10);

/**
 * The URL's range, or the default when it is not one the backend would plot
 * exactly. A future `to` becomes today, as the backend would clamp it.
 */
export function readChartRange(
  state: ChartRangeUrlState,
  now: Date = new Date()
): ChartRange {
  if (state.chartRange !== "custom") {
    return { kind: "preset", preset: state.chartRange };
  }
  const today = parseDayKey(todayKey(now)) as number;
  const from = parseDayKey(state.chartFrom);
  const toRaw = parseDayKey(state.chartTo);
  if (from === null || toRaw === null) return DEFAULT_CHART_RANGE;
  const to = Math.min(toRaw, today);
  const span = (to - from) / DAY_MS + 1;
  if (span < 1 || span > MAX_CHART_RANGE_DAYS) return DEFAULT_CHART_RANGE;
  return { kind: "custom", from: keyOf(from), to: keyOf(to) };
}

/** The query both time-series endpoints take for this range. */
export const chartRangeQuery = (range: ChartRange): TimeSeriesRangeQuery =>
  range.kind === "preset"
    ? { period: CHART_RANGE_PRESET_PERIODS[range.preset] }
    : { from: range.from, to: range.to };

/** First and last day plotted, as UTC day keys, both included. */
export interface ChartRangeDays {
  from: string;
  to: string;
}

export function chartRangeDays(
  range: ChartRange,
  now: Date = new Date()
): ChartRangeDays {
  if (range.kind === "custom") return { from: range.from, to: range.to };
  const today = parseDayKey(todayKey(now)) as number;
  const days = CHART_RANGE_PRESET_DAYS[range.preset];
  return { from: keyOf(today - (days - 1) * DAY_MS), to: keyOf(today) };
}

/** "Last 30 days", or the picked days: "1–30 Nov", "4 Dec". */
export function chartRangeLabel(range: ChartRange, locale?: string): string {
  if (range.kind === "preset") {
    return `Last ${CHART_RANGE_PRESET_LABELS[range.preset]}`;
  }
  const to = (parseDayKey(range.to) as number) + DAY_MS;
  return formatWindowLabel(
    { from: `${range.from}T00:00:00.000Z`, to: new Date(to).toISOString() },
    locale
  );
}

/** A calendar day picked in the local date picker, as its UTC day key. */
export const pickedDayToKey = (date: Date): string =>
  keyOf(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));

/** A UTC day key as the local Date a date picker shows for that day. */
export const keyToPickedDay = (key: string): Date | undefined => {
  const t = parseDayKey(key);
  if (t === null) return undefined;
  const d = new Date(t);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};
