"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { campaignsService } from "@/campaigns/campaigns.service";
import { SHOW_RECENT_ACTIVITY } from "@/campaigns/constants/campaign-detail";
import type { Campaign, CampaignStatus } from "@/campaigns/types/campaign";
import { mergeListRow } from "@/campaigns/utils/campaign-detail-metrics";
import { readHumanStats } from "@/campaigns/utils/human-engagement";

const EMPTY_CAMPAIGNS: Campaign[] = [];

/** Server state for the campaign detail screen: the campaign (backfilled from
 *  its list row), analytics, human engagement stats and the activity feed. */
export function useCampaignDetailData(id: string) {
  const campaignQuery = useQuery({
    queryKey: ["campaigns", "detail", id],
    queryFn: () => campaignsService.getCampaign(id),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const listQuery = useQuery({
    queryKey: ["campaigns", "list"],
    queryFn: () => campaignsService.listCampaigns({ page: 1, limit: 200 }),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const allCampaigns = listQuery.data ?? EMPTY_CAMPAIGNS;
  const listRow = useMemo(
    () => allCampaigns.find((c) => c.id === id),
    [allCampaigns, id]
  );
  const campaign = useMemo(
    () => mergeListRow(campaignQuery.data, listRow),
    [campaignQuery.data, listRow]
  );

  const status = (campaign?.status ?? "draft") as CampaignStatus;
  const isSent =
    status === "sent" || status === "sending" || status === "paused";

  const analyticsQuery = useQuery({
    queryKey: ["campaigns", "analytics", id],
    queryFn: () => campaignsService.getAnalytics(id),
    enabled: Boolean(campaign) && isSent,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const analytics = analyticsQuery.data;
  const human = useMemo(
    () => readHumanStats(analytics?.email),
    [analytics?.email]
  );

  // Returns [] until the backend endpoint ships, so the section shows an empty
  // state rather than the campaign lifecycle events.
  const activityQuery = useQuery({
    queryKey: ["campaigns", "detail", id, "activity"],
    queryFn: () => campaignsService.getActivity(id),
    enabled: SHOW_RECENT_ACTIVITY && Boolean(campaign) && isSent,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    campaign,
    isLoading: campaignQuery.isLoading,
    allCampaigns,
    status,
    isSent,
    analytics,
    analyticsQuery,
    human,
    activityQuery,
  };
}
