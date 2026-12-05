import { memo } from "react";

import { DeltaBadge } from "@/campaigns/components/campaign-detail/delta-badge";
import { fmtPct } from "@/campaigns/utils/campaign-detail-format";

interface RateCellProps {
  rate?: number;
  delta?: number;
  sameMix: boolean;
  isCurrent: boolean;
}

export const RateCell = memo(function RateCell({
  rate,
  delta,
  sameMix,
  isCurrent,
}: RateCellProps) {
  return (
    <span className="flex items-center gap-2">
      <span className="font-medium text-foreground">{fmtPct(rate)}</span>
      {isCurrent ? null : !sameMix ? (
        <span className="text-xs italic text-muted-foreground">
          different mix
        </span>
      ) : (
        <DeltaBadge
          delta={delta}
          className="gap-0.5 text-xs"
          iconClassName="size-3"
        />
      )}
    </span>
  );
});
