import { RefreshIcon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");

/** Shown while the card Stripe just took is waited for. */
export function CardOnFileSaving() {
  return (
    <div className="flex items-center gap-3">
      <ArrowPathIcon
        aria-hidden="true"
        className="size-5 shrink-0 animate-spin text-muted-foreground"
      />
      <p className="text-sm text-muted-foreground">Saving your card…</p>
    </div>
  );
}
