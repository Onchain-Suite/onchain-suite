import type { ChartData, ChartKind, ChartSpan, ChartSpec } from "../contracts";

export interface ChartFit {
  chart: ChartKind;
  span: ChartSpan;
}

/** The first of `wanted` that this data point offers. */
const firstOf = (allowed: readonly ChartKind[], wanted: ChartKind[]) =>
  wanted.find((k) => allowed.includes(k));

/** How many values the chart will draw: unknown (null) rows are not points. */
const countPoints = (data: ChartData): number =>
  data.rows.filter((r) => data.series.some((s) => typeof r[s.key] === "number"))
    .length;

/**
 * The chart and width that suit the data that actually came back. Pure.
 *
 * A trend (the data point leads with a line or area) keeps a time axis and
 * widens as points are added. Categories read best as few, fat shapes:
 * two or three values are parts of a whole or a short ranking, not a wide
 * bar chart; a long list needs the width.
 */
export function fitChart(
  allowed: readonly ChartKind[],
  data: ChartData
): ChartFit | null {
  const points = countPoints(data);
  if (points === 0 || data.emptyReason) return null;
  const fallback = allowed[0] ?? "bar";
  const trend = fallback === "line" || fallback === "area";
  if (trend) {
    const span: ChartSpan = points > 20 ? 3 : points > 8 ? 2 : 1;
    return { chart: fallback, span };
  }
  if (points <= 3) {
    const chart =
      data.unit === "count"
        ? firstOf(allowed, ["donut", "hbar", "bar"])
        : firstOf(allowed, ["hbar", "bar"]);
    return { chart: chart ?? fallback, span: 1 };
  }
  if (points <= 8) {
    return { chart: firstOf(allowed, ["hbar", "bar"]) ?? fallback, span: 1 };
  }
  return {
    chart: firstOf(allowed, ["bar", "hbar"]) ?? fallback,
    span: points > 16 ? 3 : 2,
  };
}

export interface FitOptions {
  /** True only for a new chart whose type nobody has chosen yet. */
  apply: boolean;
  allowed: readonly ChartKind[] | undefined;
  data: ChartData | undefined;
}

/** The draft with the data's best fit applied, when nobody has chosen yet. */
export function withFit(
  spec: ChartSpec,
  { apply, allowed, data }: FitOptions
): ChartSpec {
  if (!apply || !allowed || !data) return spec;
  const fit = fitChart(allowed, data);
  return fit ? { ...spec, ...fit } : spec;
}
