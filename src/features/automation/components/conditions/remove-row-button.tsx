"use client";

import { XMarkIcon } from "@heroicons/react/24/outline";

/** The small "x" that removes a rule, a group or a filter. */
export function RemoveRowButton({
  label,
  onClick,
}: {
  /** What it removes, for screen readers: "Remove rule". */
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <XMarkIcon aria-hidden="true" className="h-3.5 w-3.5" />
    </button>
  );
}
