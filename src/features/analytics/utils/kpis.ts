import { HEADLINE_KPIS, type KpiSpec } from "../constants/kpis";
import type { KpiValue, OrgAnalyticsOverview } from "../contracts";
import { type Delta, formatCount, formatDelta, formatPercent } from "./format";

export interface Kpi {
  label: string;
  hint: string;
  /** Formatted; null when the figure is not measured. */
  value: string | null;
  delta: Delta | null;
}

/** One headline figure, formatted, with its change against the period before. */
export function toKpi(spec: KpiSpec, v: KpiValue | undefined): Kpi {
  const known = typeof v?.value === "number" ? v.value : null;
  return {
    label: spec.label,
    hint: spec.hint,
    value:
      known === null
        ? null
        : spec.kind === "rate"
          ? formatPercent(known)
          : formatCount(known),
    delta: v ? formatDelta(v.value, v.previous, v.changePct, spec.kind) : null,
  };
}

/**
 * The headline strip from the overview's KPIs and the campaigns' send total
 * (which has no previous period, so it shows no change).
 */
export function headlineKpis(
  kpis: OrgAnalyticsOverview["kpis"] | undefined,
  messagesSent: number | null | undefined
): Kpi[] {
  return HEADLINE_KPIS.map((spec) =>
    spec.key === "messagesSent"
      ? {
          ...toKpi(spec, undefined),
          value:
            typeof messagesSent === "number" ? formatCount(messagesSent) : null,
        }
      : toKpi(spec, kpis?.[spec.key])
  );
}

/** How many of `a` per one `b` (messages per conversion); null when unknown or b is 0. */
export const perConversion = (
  a: number | null | undefined,
  b: number | null | undefined
): number | null =>
  typeof a === "number" && typeof b === "number" && b > 0
    ? Math.round((a / b) * 10) / 10
    : null;
