import { memo } from "react";

import { SUITE_TIER_ANCHORS } from "@/billing/utils/line-quote";

interface TierAnchorsProps {
  onSelect: (contacts: number) => void;
}

/** Suite tier stops under the slider. */
export const TierAnchors = memo(function TierAnchors({
  onSelect,
}: TierAnchorsProps) {
  return (
    <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
      {SUITE_TIER_ANCHORS.map((a) => (
        <button
          key={a.plan}
          type="button"
          onClick={() => onSelect(a.contacts)}
          className="transition-colors hover:text-foreground"
        >
          {a.planLabel}
        </button>
      ))}
    </div>
  );
});
