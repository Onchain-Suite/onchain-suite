import { cn } from "@/lib/utils";

import {
  SETUP_STEPS,
  type SetupStep,
} from "@/integrations/utils/migrate-settings";

export interface SetupStepperProps {
  current: SetupStep;
}

/** Where the person is in the four steps. Read only: Back and Next move. */
export function SetupStepper({ current }: SetupStepperProps) {
  const at = SETUP_STEPS.findIndex((s) => s.id === current);
  return (
    <ol aria-label="Import setup steps" className="flex flex-wrap gap-1.5">
      {SETUP_STEPS.map((s, i) => (
        <li
          key={s.id}
          aria-current={i === at ? "step" : undefined}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs",
            i === at
              ? "border-primary bg-primary/10 font-medium text-foreground"
              : i < at
                ? "border-border text-foreground"
                : "border-border text-muted-foreground"
          )}
        >
          <span className="tabular-nums">{i + 1}</span>
          {s.label}
        </li>
      ))}
    </ol>
  );
}
