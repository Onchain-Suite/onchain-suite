import { Alert02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";

export interface LoopsLoadErrorProps {
  error: unknown;
  onRetry: () => unknown;
}

/**
 * The Loops list could not be read. Says what failed and what to do, so a
 * failed read is never mistaken for "you have no Loops yet".
 */
export function LoopsLoadError({ error, onRetry }: LoopsLoadErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center px-6 py-16 text-center"
    >
      <Icon icon={Alert02Icon} className="size-8 text-muted-foreground/60" />
      <p className="mt-3 text-sm font-semibold text-foreground">
        Couldn&apos;t load your Loops
      </p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {error instanceof Error && error.message
          ? error.message
          : "The request failed."}{" "}
        Your Loops are safe. Check your connection and try again.
      </p>
      <Button className="mt-5 rounded-xl" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
