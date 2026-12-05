import Link from "next/link";
import { memo } from "react";

import { PRIVATE_ROUTES } from "@/config/app-routes";
import { cn } from "@/lib/utils";

import { RateCell } from "@/campaigns/components/campaign-detail/rate-cell";
import { CHANNEL_DISPLAY, channelKeysFor } from "@/campaigns/data/channels";
import type { Campaign } from "@/campaigns/types/campaign";
import { fmtCount } from "@/campaigns/utils/campaign-detail-format";
import {
  type DetailRates,
  rateDelta,
  rowRates,
} from "@/campaigns/utils/campaign-detail-metrics";

interface ComparisonRowProps {
  campaign: Campaign;
  isCurrent: boolean;
  sameMix: boolean;
  currentRates: DetailRates;
}

export const ComparisonRow = memo(function ComparisonRow({
  campaign: c,
  isCurrent,
  sameMix,
  currentRates,
}: ComparisonRowProps) {
  const r = isCurrent ? currentRates : rowRates(c);
  const diffable = !isCurrent && sameMix;
  const openD = diffable ? rateDelta(currentRates.open, r.open) : undefined;
  const clickD = diffable ? rateDelta(currentRates.click, r.click) : undefined;

  return (
    <tr
      className={cn(
        "border-b border-border last:border-0",
        isCurrent && "bg-primary/[0.04]"
      )}
    >
      <td className="py-3 pr-4">
        <span className="flex items-center gap-2">
          {isCurrent ? (
            <>
              <span className="truncate font-medium text-foreground">
                {c.name}
              </span>
              <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-link">
                This one
              </span>
            </>
          ) : (
            <Link
              href={`${PRIVATE_ROUTES.CAMPAIGNS}/${c.id}`}
              className="truncate font-medium text-foreground hover:text-link"
            >
              {c.name}
            </Link>
          )}
          <span className="flex items-center gap-1 text-muted-foreground">
            {channelKeysFor(c.channelsUsed).map((key) => {
              const { Icon, label } = CHANNEL_DISPLAY[key];
              return <Icon key={key} className="size-3.5" aria-label={label} />;
            })}
          </span>
        </span>
      </td>
      <td className="px-4 py-3 tabular-nums text-foreground">
        {fmtCount(c.recipients)}
      </td>
      <td className="px-4 py-3">
        <RateCell
          rate={r.open}
          delta={openD}
          sameMix={sameMix}
          isCurrent={isCurrent}
        />
      </td>
      <td className="px-4 py-3">
        <RateCell
          rate={r.click}
          delta={clickD}
          sameMix={sameMix}
          isCurrent={isCurrent}
        />
      </td>
    </tr>
  );
});
