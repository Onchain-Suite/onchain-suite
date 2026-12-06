import type { ChartData, RetentionCohort } from "../contracts";

/** Shared pieces of the measure resolvers (`resolve-metric.ts`). */

export type Row = Record<string, string | number | null>;

export const NO_CONVERSIONS =
  "Choose which on-chain events count as conversions, then this fills in.";

const shortDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
};

/** A time bucket's label: its start date, or "Wk of" it for weekly buckets. */
export const bucketLabel = (start: string, grain: "day" | "week") =>
  grain === "week" ? `Wk of ${shortDate(start)}` : shortDate(start);

export const empty = (
  categoryKey: string,
  unit: ChartData["unit"],
  emptyReason: string
): ChartData => ({
  categoryKey,
  rows: [],
  series: [],
  unit,
  total: null,
  emptyReason,
});

export const pct = (n: number | null | undefined) =>
  typeof n === "number" ? Math.round(n * 1000) / 10 : null;

/**
 * Average retention by weeks since joining, weighted by cohort size: of every
 * contact old enough to have reached week k, the share still active then.
 */
export function retentionCurve(
  cohorts: Array<Pick<RetentionCohort, "size" | "retained">>
): number[] {
  const longest = Math.max(0, ...cohorts.map((c) => c.retained.length));
  const out: number[] = [];
  for (let k = 0; k < longest; k++) {
    let active = 0;
    let size = 0;
    for (const c of cohorts) {
      if (c.size > 0 && k < c.retained.length) {
        active += c.retained[k] ?? 0;
        size += c.size;
      }
    }
    if (size > 0) out.push(Math.round((active / size) * 1000) / 10);
  }
  return out;
}
