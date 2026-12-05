import { memo } from "react";

import { StatCard } from "@/campaigns/components/campaign-detail/stat-card";
import type { Campaign, CampaignStatus } from "@/campaigns/types/campaign";
import {
  fmtCount,
  fmtPct,
  fmtWhen,
} from "@/campaigns/utils/campaign-detail-format";
import type { DetailRates } from "@/campaigns/utils/campaign-detail-metrics";
import {
  formatOpenRange,
  formatRate,
  type HumanStats,
} from "@/campaigns/utils/human-engagement";

interface CampaignDetailStatsProps {
  campaign: Campaign;
  status: CampaignStatus;
  rates: DetailRates;
  human: HumanStats;
  openDelta?: number;
  clickDelta?: number;
}

export const CampaignDetailStats = memo(function CampaignDetailStats({
  campaign,
  status,
  rates,
  human,
  openDelta,
  clickDelta,
}: CampaignDetailStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border lg:grid-cols-4">
      <StatCard label="Recipients" value={fmtCount(campaign.recipients)} />
      {/* Human first (backend 2026-11-22): clicks by people lead, and opens
          read as a range because Apple Mail Privacy Protection and bots
          inflate them. Older data has no human block and keeps the raw
          rates and their deltas. The deltas compare raw rates, so they are
          dropped beside the human numbers rather than mixing the two. */}
      <StatCard
        label="Click rate"
        value={
          human.humanClickRate !== null
            ? formatRate(human.humanClickRate)
            : fmtPct(rates.click)
        }
        delta={human.humanClickRate !== null ? undefined : clickDelta}
      />
      <StatCard
        label={human.opens ? "Open rate" : "Open / view rate"}
        value={human.opens ? formatOpenRange(human.opens) : fmtPct(rates.open)}
        delta={human.opens ? undefined : openDelta}
      />
      <StatCard
        label={status === "scheduled" ? "Scheduled" : "Sent"}
        value={fmtWhen(
          status === "scheduled" ? campaign.scheduledFor : campaign.sentAt
        )}
      />
    </div>
  );
});
