import { Tick02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import { cn } from "@/lib/utils";

import {
  STEPPER_BADGE_CLASS,
  STEPPER_LABEL_CLASS,
} from "@/settings/constants/settings-card";
import { stepperStepState } from "@/settings/utils/settings-card-parts";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");

export interface SettingsStepperProps {
  steps: string[];
  current: number;
  className?: string;
}

/**
 * Three-step progress rail ("Add DNS records → We check → Verified"). `current`
 * is the 0-based index of the active step; earlier steps render as complete.
 */
export function SettingsStepper({
  steps,
  current,
  className,
}: SettingsStepperProps) {
  return (
    <ol className={cn("flex items-center gap-x-2", className)}>
      {steps.map((label, index) => {
        const state = stepperStepState(index, current);
        return (
          <li key={label} className="flex min-w-0 items-center gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
                  STEPPER_BADGE_CLASS[state]
                )}
              >
                {state === "done" ? (
                  <CheckIcon aria-hidden="true" className="h-3.5 w-3.5" />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn("truncate text-sm", STEPPER_LABEL_CLASS[state])}
              >
                {label}
              </span>
            </div>
            {index < steps.length - 1 ? (
              <span
                aria-hidden="true"
                className="bg-border h-px w-4 shrink-0"
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
