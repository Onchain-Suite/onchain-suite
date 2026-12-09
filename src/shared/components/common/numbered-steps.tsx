import { cn } from "@/lib/utils";

export interface NumberedStepsProps {
  steps: readonly string[];
  className?: string;
}

/**
 * Steps to follow, in order, each behind a numbered disc: setup guides, a
 * source's "how it works". Server-safe; the list itself carries the order for
 * a screen reader, so the discs are decoration.
 */
export function NumberedSteps({ steps, className }: NumberedStepsProps) {
  return (
    <ol className={cn("flex flex-col gap-3", className)}>
      {steps.map((step, i) => (
        <li key={step} className="flex items-start gap-3 text-sm">
          <span
            aria-hidden="true"
            className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-medium tabular-nums text-muted-foreground"
          >
            {i + 1}
          </span>
          <span className="pt-0.5 leading-relaxed text-foreground">{step}</span>
        </li>
      ))}
    </ol>
  );
}
