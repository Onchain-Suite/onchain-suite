import { ChartIncreaseIcon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";

import { cn } from "@/lib/utils";

import { fmtDeltaPts, isNum } from "@/campaigns/utils/campaign-detail-format";

const TrendIcon = hugeicon(ChartIncreaseIcon, "ArrowTrendingUpIcon");

interface DeltaBadgeProps {
  delta?: number;
  className: string;
  iconClassName: string;
}

/** A signed point delta with a trend arrow; renders nothing when unknown. */
export const DeltaBadge = memo(function DeltaBadge({
  delta,
  className,
  iconClassName,
}: DeltaBadgeProps) {
  if (!isNum(delta)) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center font-medium",
        delta >= 0 ? "text-success" : "text-error",
        className
      )}
    >
      <TrendIcon
        className={cn(iconClassName, delta < 0 && "rotate-180")}
        aria-hidden="true"
      />
      {fmtDeltaPts(delta)}
    </span>
  );
});
