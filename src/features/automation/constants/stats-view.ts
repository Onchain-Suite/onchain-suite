/** Text colour per automation status in the report table; unknown falls back to muted. */
export const STATUS_TONE: Record<string, string> = {
  active: "text-success",
  paused: "text-warning",
  draft: "text-muted-foreground",
};

export const FALLBACK_STATUS_TONE = "text-muted-foreground";

export const EMAIL_KINDS_SCOPE =
  "Distinct contacts enrolled in any automation in the last 30 days, each counted once";

export const REPORT_ERROR_FALLBACK = "The automation metrics request failed.";

export interface ReportColumn {
  label: string;
  className: string;
}

/** Report table columns, in order. */
export const REPORT_COLUMNS: readonly ReportColumn[] = [
  { label: "Automation", className: "px-5 py-3" },
  { label: "Status", className: "px-4 py-3" },
  { label: "Enrolments", className: "px-4 py-3 text-right" },
  { label: "Delivered", className: "px-4 py-3 text-right" },
  { label: "Open rate", className: "px-4 py-3 text-right" },
  { label: "CTR", className: "px-4 py-3 text-right" },
  { label: "Completion", className: "px-4 py-3 text-right" },
];
