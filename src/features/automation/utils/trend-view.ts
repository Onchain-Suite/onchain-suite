import type {
  AutomationTimeSeriesPoint,
  TrendKindSplit,
} from "@/features/automation/automation.service";

/** Which contacts the trend plots: everyone, or one side of the split. */
export type TrendKind = "all" | "company" | "nonCompany";
/** One point per UTC day, or per UTC calendar month. */
export type TrendGroup = "day" | "month";

export interface TrendViewPoint {
  /** `YYYY-MM-DD` for a day, `YYYY-MM` for a month. */
  key: string;
  label: string;
  entries: number;
  delivered: number;
}

export interface TrendView {
  points: TrendViewPoint[];
  /**
   * False when a side of the split was asked for but the backend could not
   * read it: the chart says so rather than plotting zeroes.
   */
  available: boolean;
  /** Enrolments / deliveries whose email kind is unknown, left out of a side. */
  unknown: { entries: number; delivered: number };
}

const MONTH_LABEL = new Intl.DateTimeFormat(undefined, {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const DAY_LABEL = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** "2026-10-26" → "Oct 26"; "2026-10" → "Oct 2026". UTC, like the buckets. */
export function trendLabel(key: string): string {
  const iso = key.length === 7 ? `${key}-01` : key;
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return key;
  return key.length === 7 ? MONTH_LABEL.format(d) : DAY_LABEL.format(d);
}

function pick(
  point: AutomationTimeSeriesPoint,
  kind: Exclude<TrendKind, "all">
): { entries: number; delivered: number } | null {
  const split: TrendKindSplit | undefined = point.byKind;
  return split ? split[kind] : null;
}

/**
 * The series as the chart draws it: filtered to one side of the split if
 * asked, then summed per month if asked. A month's total is the exact sum of
 * its days, so nothing is estimated. A partial first or last month is only
 * the days in range; the card's range label says which days those are.
 */
export function buildTrendView(
  series: readonly AutomationTimeSeriesPoint[],
  kind: TrendKind,
  group: TrendGroup
): TrendView {
  let available = true;
  const unknown = { entries: 0, delivered: 0 };
  const byKey = new Map<string, TrendViewPoint>();

  for (const point of series) {
    let counts = { entries: point.entries, delivered: point.delivered };
    if (kind !== "all") {
      const side = pick(point, kind);
      if (!side) {
        available = false;
        counts = { entries: 0, delivered: 0 };
      } else {
        counts = side;
        unknown.entries += point.byKind?.unknown.entries ?? 0;
        unknown.delivered += point.byKind?.unknown.delivered ?? 0;
      }
    }
    const key = group === "month" ? point.date.slice(0, 7) : point.date;
    const into = byKey.get(key) ?? {
      key,
      label: trendLabel(key),
      entries: 0,
      delivered: 0,
    };
    into.entries += counts.entries;
    into.delivered += counts.delivered;
    byKey.set(key, into);
  }

  return { points: [...byKey.values()], available, unknown };
}
