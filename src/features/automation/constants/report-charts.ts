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
