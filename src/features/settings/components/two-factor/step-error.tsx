import { memo } from "react";

import { cn } from "@/lib/utils";

import { ExclamationCircleIcon } from "./two-factor-icons";

interface StepErrorProps {
  message: string;
  centered?: boolean;
}

/** Inline error line under a step's input; renders nothing when empty. */
export const StepError = memo(function StepError({
  message,
  centered,
}: StepErrorProps) {
  if (!message) return null;
  return (
    <p
      className={cn(
        "text-xs text-error flex items-center gap-1.5",
        centered && "justify-center"
      )}
    >
      <ExclamationCircleIcon className="h-3 w-3" aria-hidden="true" /> {message}
    </p>
  );
});
