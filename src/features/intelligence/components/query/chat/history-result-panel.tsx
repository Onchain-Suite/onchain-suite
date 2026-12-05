import { ArrowLeft01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import type { ReactNode } from "react";

import { Icon } from "@/components/common";

import { cn } from "@/lib/utils";

interface HistoryResultPanelProps {
  chatFill: boolean;
  onBack: () => void;
  onClose: () => void;
  /** The replayed SQL run's outcome. */
  children: ReactNode;
}

/** A replayed SQL run, opened from History. */
export function HistoryResultPanel({
  chatFill,
  onBack,
  onClose,
  children,
}: HistoryResultPanelProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-border bg-card",
        chatFill && "flex min-h-0 flex-1 flex-col"
      )}
    >
      <div className="flex items-center gap-3 border-b border-border px-5 py-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to history"
          title="Back to history"
          className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
        >
          <Icon icon={ArrowLeft01Icon} className="h-4 w-4" />
        </button>
        <span className="text-sm font-medium text-foreground">
          Query result
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close history"
          className="ml-auto rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
        >
          <Icon icon={Cancel01Icon} className="h-4 w-4" />
        </button>
      </div>
      <div className={cn("p-4", chatFill && "min-h-0 flex-1 overflow-y-auto")}>
        {children}
      </div>
    </div>
  );
}
