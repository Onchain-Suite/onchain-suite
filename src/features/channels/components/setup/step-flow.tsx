import { Tick02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";

import { cn } from "@/lib/utils";

import { type FlowStep, nextStep } from "@/channels/utils/setup-flow";

export interface StepFlowProps {
  steps: readonly FlowStep[];
  /** What the line is progress of, for a screen reader: "Email setup". */
  label: string;
}

/**
 * The three-node progress line every channel's setup opens with: what is done,
 * what is next, and what "live" looks like. Each channel words its own nodes.
 */
export function StepFlow({ steps, label }: StepFlowProps) {
  const current = nextStep(steps);
  return (
    <ol
      aria-label={label}
      className="flex flex-col gap-3 sm:flex-row sm:items-center"
    >
      {steps.map((step, index) => {
        const isCurrent = current === index;
        return (
          <li
            key={step.label}
            aria-current={isCurrent ? "step" : undefined}
            className="flex items-center gap-2.5 text-sm sm:flex-1 sm:last:flex-none"
          >
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums",
                step.done
                  ? "border-success bg-success text-on-status"
                  : isCurrent
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-muted text-muted-foreground"
              )}
            >
              {step.done ? (
                <Icon icon={Tick02Icon} className="size-3.5" />
              ) : (
                index + 1
              )}
            </span>
            <span
              className={cn(
                "whitespace-nowrap",
                step.done || isCurrent
                  ? "text-foreground"
                  : "text-muted-foreground",
                isCurrent && "font-medium"
              )}
            >
              {step.label}
              <span className="sr-only">
                {step.done ? " (done)" : isCurrent ? " (next)" : ""}
              </span>
            </span>
            {index < steps.length - 1 ? (
              <span
                aria-hidden="true"
                className={cn(
                  "hidden h-px min-w-6 flex-1 sm:block",
                  step.done ? "bg-success/60" : "bg-border"
                )}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
