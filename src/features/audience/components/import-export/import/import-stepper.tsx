import { memo } from "react";

import { CheckIcon } from "@/audience/components/import-export/icons";
import { IMPORT_STEPS } from "@/audience/constants/import-export";
import type { ImportStep } from "@/audience/types/import-export";

interface ImportStepperProps {
  importStep: ImportStep;
  onRestart: () => void;
}

/** Upload, map fields, complete progress indicator. */
export const ImportStepper = memo(function ImportStepper({
  importStep,
  onRestart,
}: ImportStepperProps) {
  return (
    <div className="flex items-center justify-center">
      {IMPORT_STEPS.map((step, index) => {
        const stepIndex = IMPORT_STEPS.findIndex((s) => s.id === importStep);
        const currentIndex = IMPORT_STEPS.findIndex((s) => s.id === step.id);
        const isActive = step.id === importStep;
        const isCompleted = currentIndex < stepIndex;
        const isLast = index === IMPORT_STEPS.length - 1;

        return (
          <div key={step.id} className="flex items-center">
            <button
              onClick={() => {
                if (isCompleted && step.id === "upload") onRestart();
              }}
              disabled={!isCompleted}
              className={`flex items-center gap-3 ${isCompleted ? "cursor-pointer" : "cursor-default"}`}
            >
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-all ${
                  isCompleted
                    ? "bg-primary text-primary-foreground"
                    : isActive
                      ? "bg-primary/20 text-link ring-2 ring-primary/50"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {isCompleted ? (
                  <CheckIcon className="h-4 w-4" aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </div>
              <span
                className={`text-sm font-medium ${
                  isActive
                    ? "text-link"
                    : isCompleted
                      ? "hidden text-foreground sm:inline"
                      : "hidden text-muted-foreground sm:inline"
                }`}
              >
                {step.label}
              </span>
            </button>
            {!isLast && (
              <div
                className={`mx-2 h-0.5 w-6 rounded-full transition-colors sm:mx-4 sm:w-16 ${
                  isCompleted ? "bg-primary" : "bg-border"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
});
