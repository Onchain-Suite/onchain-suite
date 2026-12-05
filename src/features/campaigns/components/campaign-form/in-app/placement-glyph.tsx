import { memo } from "react";

import type { PushPlacement } from "@/campaigns/campaigns.service";

interface PlacementGlyphProps {
  placement: PushPlacement;
}

/** Small schematic used inside a placement card. */
export const PlacementGlyph = memo(function PlacementGlyph({
  placement,
}: PlacementGlyphProps) {
  return (
    <div className="relative h-16 w-full overflow-hidden rounded-md bg-muted">
      {placement === "banner" ? (
        <div className="absolute inset-x-1 top-1 h-2 rounded-sm bg-primary/70" />
      ) : null}
      {placement === "modal" ? (
        <div className="absolute left-1/2 top-1/2 h-6 w-10 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-primary/70" />
      ) : null}
      {placement === "slide-in" ? (
        <div className="absolute bottom-1 right-1 h-5 w-8 rounded-sm bg-primary/70" />
      ) : null}
      {placement === "inline" ? (
        <div className="absolute left-1/2 top-1/2 h-3 w-12 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-primary/70" />
      ) : null}
      {placement === "mobile-push" ? (
        <div className="absolute left-1/2 top-1 h-14 w-8 -translate-x-1/2 rounded-md border border-border bg-background">
          <div className="mx-auto mt-3 h-2 w-5 rounded-sm bg-primary/70" />
        </div>
      ) : null}
    </div>
  );
});
