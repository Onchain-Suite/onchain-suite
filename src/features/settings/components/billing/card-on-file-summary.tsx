import { CreditCardIcon as CreditCardGlyph } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { StatusPill } from "../settings-card";
import type { CardOnFileView } from "@/settings/utils/card-on-file-view";

const CreditCardIcon = hugeicon(CreditCardGlyph, "CreditCardIcon");

export interface CardOnFileSummaryProps {
  view: CardOnFileView;
  isPending: boolean;
  onAction: () => void;
}

/** The card (or its absence) and the button that adds, updates or changes it. */
export function CardOnFileSummary({
  view,
  isPending,
  onAction,
}: CardOnFileSummaryProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <CreditCardIcon aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-foreground">
              {view.title}
            </span>
            {view.pill ? (
              <StatusPill tone="success">{view.pill}</StatusPill>
            ) : null}
          </div>
          {view.note ? (
            <p className="mt-0.5 text-xs text-muted-foreground">{view.note}</p>
          ) : null}
        </div>
      </div>

      <Button
        className="shrink-0"
        variant={view.hasCard ? "outline" : "default"}
        disabled={isPending}
        onClick={onAction}
      >
        {isPending ? "Redirecting…" : view.actionLabel}
      </Button>
    </div>
  );
}
