import type { CSSProperties } from "react";

/**
 * Recharts' default tooltip is a white box with a light-grey label, unreadable
 * in dark mode. Every other element draws from theme tokens, so the tooltip
 * does too.
 */
export const TOOLTIP_CONTENT_STYLE: CSSProperties = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: "0.5rem",
  color: "var(--popover-foreground)",
};
export const TOOLTIP_LABEL_STYLE: CSSProperties = {
  color: "var(--foreground)",
};
export const TOOLTIP_ITEM_STYLE: CSSProperties = {
  color: "var(--popover-foreground)",
};
export const TOOLTIP_CURSOR = { stroke: "var(--border)" };

export const PERFORMANCE_HINT =
  "Drag across the chart, or click a day, to show only the entries enrolled in that window. The date range above the entries table does the same from the keyboard.";

export const PERFORMANCE_EMPTY_TITLE = "No performance data yet";
export const PERFORMANCE_EMPTY_BODY =
  "Entries and revenue trends appear here once the automation starts processing users.";
