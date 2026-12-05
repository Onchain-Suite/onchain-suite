import { memo } from "react";

import { cn } from "@/lib/utils";

import { LINES } from "@/billing/constants/plan-picker";
import type { PlanSelection } from "@/billing/types/plan-picker";

interface LineChooserProps {
  value: PlanSelection;
  onChange: (selection: PlanSelection) => void;
}

/** Line chooser: Suite / Send / PAYG. */
export const LineChooser = memo(function LineChooser({
  value,
  onChange,
}: LineChooserProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Plan line"
      className="grid gap-2 sm:grid-cols-3"
    >
      {LINES.map((l) => {
        const active = value === l.id;
        return (
          <button
            key={l.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(l.id)}
            className={cn(
              "rounded-xl border-2 bg-card px-4 py-3 text-left transition-colors",
              active
                ? "border-primary shadow-sm"
                : "border-border hover:border-muted-foreground/40"
            )}
          >
            <span
              className={cn(
                "block text-[15px] font-semibold",
                active ? "text-link" : "text-foreground"
              )}
            >
              {l.name}
            </span>
            <span className="block text-xs text-muted-foreground">{l.sub}</span>
          </button>
        );
      })}
    </div>
  );
});
