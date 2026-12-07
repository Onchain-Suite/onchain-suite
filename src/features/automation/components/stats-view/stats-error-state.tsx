import { Alert02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);

interface StatsErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function StatsErrorState({ message, onRetry }: StatsErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
      <ExclamationTriangleIcon
        aria-hidden="true"
        className="h-8 w-8 text-muted-foreground/60"
      />
      <p className="mt-3 text-sm font-semibold text-foreground">
        Couldn&apos;t build the stats view
      </p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{message}</p>
      <Button className="mt-5 rounded-xl" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
