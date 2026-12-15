import type {
  TrendGroup,
  TrendKind,
} from "@/features/automation/utils/trend-view";

export const TREND_KIND_OPTIONS: { value: TrendKind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "company", label: "Company" },
  { value: "nonCompany", label: "Non-company" },
];

export const TREND_GROUP_OPTIONS: { value: TrendGroup; label: string }[] = [
  { value: "day", label: "Daily" },
  { value: "month", label: "Monthly" },
];

/** URL keys of the trend card's filters, beside its `chart*` date range. */
export const TREND_VIEW_URL_KEYS = {
  kind: "trendKind",
  group: "trendGroup",
} as const;
