import { parseAsString, parseAsStringLiteral } from "nuqs/server";

import type { AutomationTimeSeriesPeriod } from "@/automation/contracts";

/** Quick ranges offered on both automation charts, newest day = today. */
export const CHART_RANGE_PRESETS = ["7d", "30d", "90d"] as const;
export type ChartRangePreset = (typeof CHART_RANGE_PRESETS)[number];

export const DEFAULT_CHART_RANGE_PRESET: ChartRangePreset = "30d";

export const CHART_RANGE_PRESET_LABELS: Record<ChartRangePreset, string> = {
  "7d": "7 days",
  "30d": "30 days",
  "90d": "90 days",
};

export const CHART_RANGE_PRESET_PERIODS: Record<
  ChartRangePreset,
  AutomationTimeSeriesPeriod
> = { "7d": "7days", "30d": "30days", "90d": "90days" };

export const CHART_RANGE_PRESET_DAYS: Record<ChartRangePreset, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
};

/** The backend refuses longer ranges (onchain-backend `day-range.ts`). */
export const MAX_CHART_RANGE_DAYS = 366;

/**
 * URL state for a chart's date range. Named `chart*` so they never collide
 * with the entries list's `from` / `to`, which are ISO instants with a
 * different meaning (a half-open spike window, not whole days).
 */
export const chartRangeParsers = {
  chartRange: parseAsStringLiteral([
    ...CHART_RANGE_PRESETS,
    "custom",
  ] as const).withDefault(DEFAULT_CHART_RANGE_PRESET),
  chartFrom: parseAsString,
  chartTo: parseAsString,
};

/** The picker's toggle: the presets, then "Custom" for two picked days. */
export const CHART_RANGE_MODE_OPTIONS: {
  value: ChartRangePreset | "custom";
  label: string;
}[] = [
  ...CHART_RANGE_PRESETS.map((value) => ({
    value,
    label: CHART_RANGE_PRESET_LABELS[value],
  })),
  { value: "custom", label: "Custom" },
];
