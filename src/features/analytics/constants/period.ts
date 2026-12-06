import { parseAsStringLiteral } from "nuqs/server";

import type { AnalyticsPeriod } from "../contracts";

export const PERIOD_IDS = [
  "7d",
  "30d",
  "90d",
] as const satisfies readonly AnalyticsPeriod[];

/** The period a dashboard opens on when neither the URL nor it names one. */
export const DEFAULT_PERIOD: AnalyticsPeriod = "30d";

interface PeriodOption {
  id: AnalyticsPeriod;
  label: string;
}

export const PERIOD_OPTIONS: PeriodOption[] = [
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
];

/** `?period=`: a bad value falls back to the dashboard's own period. */
export const periodParser = parseAsStringLiteral(PERIOD_IDS).withOptions({
  history: "replace",
  scroll: false,
});
