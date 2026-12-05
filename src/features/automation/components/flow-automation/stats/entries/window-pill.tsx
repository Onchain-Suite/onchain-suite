import { formatWindowLabel } from "@/automation/utils/chart-window";

export interface WindowPillProps {
  window: { from: string | null; to: string | null };
  onClear: () => void;
}

/**
 * "Showing 3–5 Dec · Clear": the date window picked on the chart or in the
 * date range, with one control to drop it. Renders nothing without one.
 */
export function WindowPill({ window, onClear }: WindowPillProps) {
  const label = formatWindowLabel(window);
  if (!label) return null;
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-link">
      <span>Showing {label}</span>
      <span aria-hidden="true">·</span>
      <button
        type="button"
        onClick={onClear}
        aria-label={`Clear the ${label} window`}
        className="underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        Clear
      </button>
    </div>
  );
}
