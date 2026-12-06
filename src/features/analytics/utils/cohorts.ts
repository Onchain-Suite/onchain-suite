import type { RetentionCohortsReport } from "../contracts";

/** The cohort grid's rows: share of each cohort still active, by week since joining. Pure. */

/** Percent still active; "future" for a week not reached yet, "unknown" when unread. */
type CohortCell = number | "future" | "unknown";

export interface CohortRow {
  label: string;
  /** null when the response did not say how many contacts the cohort has. */
  size: number | null;
  cells: CohortCell[];
}

const cell = (size: number | null, kept: number | null): CohortCell =>
  size === null || kept === null
    ? "unknown"
    : Math.round((kept / size) * 1000) / 10;

export function cohortGrid(
  report: RetentionCohortsReport,
  weeks = 8
): CohortRow[] {
  return report.cohorts
    .filter((c) => c.size === null || c.size > 0)
    .slice(-weeks)
    .map((c) => {
      const d = new Date(c.cohortWeek);
      const label = Number.isNaN(d.getTime())
        ? c.cohortWeek
        : d.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            timeZone: "UTC",
          });
      return {
        label,
        size: c.size,
        cells: Array.from({ length: weeks }, (_, k) =>
          k < c.retained.length ? cell(c.size, c.retained[k] ?? null) : "future"
        ),
      };
    });
}
