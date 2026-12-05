import { RefreshIcon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");

interface SubmitFooterProps {
  isSubmitting: boolean;
  disabled: boolean;
  label: string;
  hint: string;
  onContinue: () => void;
}

/** The checkout button and the line of fine print under it. */
export const SubmitFooter = memo(function SubmitFooter({
  isSubmitting,
  disabled,
  label,
  hint,
  onContinue,
}: SubmitFooterProps) {
  return (
    <div className="mt-8 flex flex-col items-center gap-3">
      <Button
        type="button"
        size="lg"
        onClick={onContinue}
        disabled={isSubmitting || disabled}
        className="w-full rounded-xl px-8 sm:w-auto"
      >
        {isSubmitting ? (
          <>
            <ArrowPathIcon
              aria-hidden="true"
              className="mr-2 h-4 w-4 animate-spin"
            />
            Setting things up…
          </>
        ) : (
          label
        )}
      </Button>
      <p className="text-center text-xs text-muted-foreground">{hint}</p>
    </div>
  );
});
