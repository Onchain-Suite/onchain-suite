"use client";

import { useMemo } from "react";

import type { CampaignAnalytics } from "@/campaigns/campaigns.service";
import type { Campaign } from "@/campaigns/types/campaign";
import {
  findPrevSameMix,
  rateDelta,
  resolveChannels,
  resolveRates,
  rowRates,
} from "@/campaigns/utils/campaign-detail-metrics";

interface UseCampaignDetailMetricsArgs {
  campaign: Campaign | undefined;
  allCampaigns: Campaign[];
  analytics: CampaignAnalytics | undefined;
}

/** Headline rates, same-mix deltas and the channels to show a funnel for. */
export function useCampaignDetailMetrics({
  campaign,
  allCampaigns,
  analytics,
}: UseCampaignDetailMetricsArgs) {
  const rates = useMemo(
    () => resolveRates(campaign, analytics),
    [campaign, analytics]
  );
  const prevSameMix = useMemo(
    () => findPrevSameMix(campaign, allCampaigns),
    [campaign, allCampaigns]
  );
  const prevRates = prevSameMix ? rowRates(prevSameMix) : undefined;
  const openDelta = rateDelta(rates.open, prevRates?.open);
  const clickDelta = rateDelta(rates.click, prevRates?.click);
  const channels = useMemo(
    () => resolveChannels(campaign, analytics),
    [campaign, analytics]
  );

  return { rates, openDelta, clickDelta, channels };
}
