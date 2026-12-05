import type { FormAnalyticsRange } from "../contracts";

/** One option in the form performance range picker. */
export interface FormAnalyticsRangeOption {
  value: FormAnalyticsRange;
  label: string;
}

export const FORM_ANALYTICS_RANGES: readonly FormAnalyticsRangeOption[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "all", label: "All time" },
];
