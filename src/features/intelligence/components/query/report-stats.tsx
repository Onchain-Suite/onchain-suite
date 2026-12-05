import {
  formatByKind,
  formatCount,
  formatNumber,
  formatUsd,
  numberKindForColumn,
} from "@/utils/number-format";

import type { IntelligenceQueryReportStat } from "@/intelligence/intelligence.service";

const prettifyLabel = (value: string) =>
  value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

/**
 * A stat value in its column's unit. USD compacts on the headline only (the
 * tile is labelled with the unit), everything else follows the shared policy.
 */
export const formatStatValue = (
  key: string,
  value: number,
  opts: { compact?: boolean } = {}
): string => {
  const kind = numberKindForColumn(key);
  if (kind === "usd") return formatUsd(value, opts);
  if (kind === "number") return formatNumber(value, opts);
  return formatByKind(value, kind);
};

/** The headline figure: an average for rates/prices, a total otherwise. */
export const statHeadline = (stat: IntelligenceQueryReportStat) =>
  stat.aggregate === "avg"
    ? { label: "Average", value: stat.avg }
    : { label: "Total", value: stat.sum };

/** One line of context: what the figure covers, and the spread behind it. */
export const statDetail = (stat: IntelligenceQueryReportStat): string =>
  `Avg ${formatStatValue(stat.key, stat.avg)} · Min ${formatStatValue(
    stat.key,
    stat.min
  )} · Max ${formatStatValue(stat.key, stat.max)} · ${formatCount(
    stat.count
  )} row${stat.count === 1 ? "" : "s"}`;

export interface ReportStatsProps {
  stats: IntelligenceQueryReportStat[];
  compact: boolean;
}

export function ReportStats({ stats, compact }: ReportStatsProps) {
  if (stats.length === 0) return null;
  if (compact) {
    return (
      <div className="flex flex-wrap gap-2">
        {stats.map((stat) => {
          const headline = statHeadline(stat);
          return (
            <span
              key={stat.key}
              className="inline-flex items-baseline gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs"
              title={`${headline.label} across all rows. ${statDetail(stat)}`}
            >
              <span className="text-muted-foreground">
                {prettifyLabel(stat.key)}
              </span>
              <span className="font-semibold text-foreground">
                {formatStatValue(stat.key, headline.value, { compact: true })}
              </span>
            </span>
          );
        })}
      </div>
    );
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => {
        const headline = statHeadline(stat);
        return (
          <div
            key={stat.key}
            className="rounded-2xl border border-border bg-card p-4"
          >
            <div className="truncate text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              {prettifyLabel(stat.key)} · {headline.label}
            </div>
            <div
              className="mt-2 text-xl font-semibold tracking-tight text-foreground"
              title={formatStatValue(stat.key, headline.value)}
            >
              {formatStatValue(stat.key, headline.value, { compact: true })}
            </div>
            <div className="mt-2 text-[11px] text-muted-foreground">
              {statDetail(stat)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
