import type { ChartConfig } from "@/components/ui/chart";

/** Bars are grouped in a shared card; the legend is plain HTML below the plot
 *  so it can carry the value as well as the swatch. */
export const SERIES = {
  captured: { label: "Enrolments", color: "var(--chart-1)" },
  open: { label: "Open rate", color: "var(--chart-1)" },
  ctr: { label: "CTR", color: "var(--chart-2)" },
  company: { label: "Company domains", color: "var(--chart-1)" },
  consumer: { label: "Consumer providers", color: "var(--chart-3)" },
} as const;

export const CHART_HEIGHT = "h-56";

/** Bars shown by the per-automation charts before the tail is folded. */
export const DEFAULT_CHART_LIMIT = 8;

/** Category-axis label budgets (characters) per chart. */
export const CAPTURED_LABEL_MAX = 22;
export const ENGAGEMENT_LABEL_MAX = 14;

export const TREND_CONFIG = {
  entries: { label: "Enrolments", color: "var(--chart-1)" },
  delivered: { label: "Delivered", color: "var(--chart-2)" },
} satisfies ChartConfig;

export const DOMAIN_DESCRIPTION =
  "Every email on file, split by whether the domain belongs to a company.";

export const DOMAIN_CONFIG = {
  company: { label: SERIES.company.label, color: SERIES.company.color },
  consumer: { label: SERIES.consumer.label, color: SERIES.consumer.color },
} satisfies ChartConfig;

export const FUNNEL_CONFIG = {
  value: { label: "Emails", color: SERIES.captured.color },
} satisfies ChartConfig;

export const CAPTURED_CONFIG = {
  captured: { label: SERIES.captured.label, color: SERIES.captured.color },
} satisfies ChartConfig;

export const RATE_CONFIG = {
  openRate: { label: SERIES.open.label, color: SERIES.open.color },
  clickRate: { label: SERIES.ctr.label, color: SERIES.ctr.color },
} satisfies ChartConfig;
