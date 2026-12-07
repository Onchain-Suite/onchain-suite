import type { ChartData } from "../contracts";
import type { SourceData } from "../hooks/use-analytics-source";
import { bucketLabel, empty, NO_CONVERSIONS } from "./metric-helpers";

/** Measures over time: reach, conversions, conversion rate. */

export function reachOverTime(d: Partial<SourceData>): ChartData {
  const ts = d.timeseries;
  if (!ts) return empty("bucket", "count", "Loading.");
  const rows = ts.series.map((b) => ({
    bucket: bucketLabel(b.start, ts.grain),
    reach: b.reach ?? null,
  }));
  return {
    categoryKey: "bucket",
    rows,
    series: [{ key: "reach", label: "Wallets reached" }],
    unit: "count",
    total: d.overview?.kpis.walletsReached.value ?? null,
    ...(rows.every((r) => r.reach === 0)
      ? { emptyReason: "No message reached a wallet in this period." }
      : {}),
  };
}

export function conversionsOverTime(d: Partial<SourceData>): ChartData {
  const ts = d.timeseries;
  if (!ts) return empty("bucket", "count", "Loading.");
  if (
    ts.series.every(
      (b) => b.conversions === null || b.conversions === undefined
    )
  ) {
    return empty("bucket", "count", NO_CONVERSIONS);
  }
  return {
    categoryKey: "bucket",
    rows: ts.series.map((b) => ({
      bucket: bucketLabel(b.start, ts.grain),
      conversions: b.conversions ?? null,
    })),
    series: [{ key: "conversions", label: "Conversions" }],
    unit: "count",
    total: d.overview?.kpis.onChainConversions.value ?? null,
  };
}

export function conversionRateOverTime(d: Partial<SourceData>): ChartData {
  const ts = d.timeseries;
  if (!ts) return empty("bucket", "percent", "Loading.");
  if (
    ts.series.every(
      (b) => b.conversions === null || b.conversions === undefined
    )
  ) {
    return empty("bucket", "percent", NO_CONVERSIONS);
  }
  const rows = ts.series.map((b) => ({
    bucket: bucketLabel(b.start, ts.grain),
    rate:
      b.reach && typeof b.conversions === "number"
        ? Math.round((b.conversions / b.reach) * 1000) / 10
        : null,
  }));
  return {
    categoryKey: "bucket",
    rows,
    series: [{ key: "rate", label: "Conversion rate" }],
    unit: "percent",
    total: null,
  };
}
