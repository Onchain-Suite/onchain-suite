import { memo } from "react";

import { cn } from "@/lib/utils";

import type { PushPlacement } from "@/campaigns/campaigns.service";
import { PlacementGlyph } from "@/campaigns/components/campaign-form/in-app/placement-glyph";
import {
  PLACEMENT_BLURB,
  PLACEMENTS,
} from "@/campaigns/constants/in-app-message";
import type { InAppFieldSetter } from "@/campaigns/types/in-app-message";

interface PlacementPickerProps {
  placement: PushPlacement;
  onSet: InAppFieldSetter;
}

export const PlacementPicker = memo(function PlacementPicker({
  placement,
  onSet,
}: PlacementPickerProps) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-foreground">
        Where it appears
      </p>
      <div className="grid grid-cols-2 gap-3">
        {PLACEMENTS.map((p) => {
          const active = placement === p.key;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => onSet("pushPlacement", p.key)}
              className={cn(
                "rounded-xl border p-3 text-left transition-colors",
                active
                  ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                  : "border-border bg-card hover:border-primary/40"
              )}
            >
              <PlacementGlyph placement={p.key} />
              <div className="mt-2 text-sm font-medium text-foreground">
                {p.label}
              </div>
              <div className="text-xs text-muted-foreground">{p.desc}</div>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {PLACEMENT_BLURB[placement]}
      </p>
    </div>
  );
});
