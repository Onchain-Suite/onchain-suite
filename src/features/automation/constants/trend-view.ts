import { parseAsStringLiteral } from "nuqs/server";

import type { TrendGroup, TrendKind } from "@/automation/utils/trend-view";

export const TREND_KIND_OPTIONS: { value: TrendKind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "company", label: "Company" },
  { value: "nonCompany", label: "Non-company" },
];

export const TREND_GROUP_OPTIONS: { value: TrendGroup; label: string }[] = [
  { value: "day", label: "Daily" },
  { value: "month", label: "Monthly" },
];

/** URL state of the trend card's filters, beside its `chart*` date range. */
export const trendViewParsers = {
  trendKind: parseAsStringLiteral([
    "all",
    "company",
    "nonCompany",
  ] as const).withDefault("all"),
  trendGroup: parseAsStringLiteral(["day", "month"] as const).withDefault(
    "day"
  ),
};
