import type { CampaignAnalytics } from "@/campaigns/campaigns.service";
import type { Campaign } from "@/campaigns/types/campaign";
import { isNum } from "@/campaigns/utils/campaign-detail-format";
import {
  campaignRates,
  campaignUsesEmail,
  SENT_STATUSES,
} from "@/campaigns/utils/rates";

export interface DetailRates {
  open?: number;
  click?: number;
}

export interface DetailChannels {
  email: boolean;
  inapp: boolean;
}

/** Max previous campaigns listed in the comparison table. */
const COMPARISON_LIMIT = 4;

const newestFirst = (a: Campaign, b: Campaign) =>
  (b.sentAt?.getTime() ?? 0) - (a.sentAt?.getTime() ?? 0);

/** A campaign's channel mix, normalized so rows with the SAME mix are
 *  comparable (email-only vs push-heavy funnels aren't). */
export const channelMixKey = (c?: Campaign | null) => {
  const chans = (c?.channelsUsed ?? []).filter(Boolean);
  if (chans.length === 0) return "email";
  return [...new Set(chans)].sort().join("+");
};

/** Rates read straight off a `GET /campaigns` list row (already percentages). */
export const rowRates = (c: Campaign): DetailRates => ({
  open: c.openRateOfDelivered ?? c.openRateOfAudience ?? c.openRate,
  click: c.clickRateOfDelivered ?? c.clickRateOfAudience ?? c.clickRate,
});

/** `mine - base`, or undefined when either side is unknown. */
export const rateDelta = (mine?: number, base?: number) =>
  isNum(mine) && isNum(base) ? mine - base : undefined;

/**
 * The single-campaign endpoint can omit the audience/timestamp/rate fields that
 * the list rows carry; fill them from the list row when missing.
 */
export function mergeListRow(
  base: Campaign | undefined,
  listRow: Campaign | undefined
): Campaign | undefined {
  if (!base) return listRow;
  if (!listRow) return base;
  return {
    ...base,
    recipients: base.recipients ?? listRow.recipients,
    delivered: base.delivered ?? listRow.delivered,
    sentAt: base.sentAt ?? listRow.sentAt,
    scheduledFor: base.scheduledFor ?? listRow.scheduledFor,
    channelsUsed: base.channelsUsed ?? listRow.channelsUsed,
    openRateOfDelivered:
      base.openRateOfDelivered ?? listRow.openRateOfDelivered,
    clickRateOfDelivered:
      base.clickRateOfDelivered ?? listRow.clickRateOfDelivered,
    openRateOfAudience: base.openRateOfAudience ?? listRow.openRateOfAudience,
    clickRateOfAudience:
      base.clickRateOfAudience ?? listRow.clickRateOfAudience,
    openRate: base.openRate ?? listRow.openRate,
    clickRate: base.clickRate ?? listRow.clickRate,
    opens: base.opens ?? listRow.opens,
    clicks: base.clicks ?? listRow.clicks,
  };
}

/** Headline rates: prefer the precise per-channel analytics, fall back to the row. */
export function resolveRates(
  campaign: Campaign | undefined,
  analytics: CampaignAnalytics | undefined
): DetailRates {
  if (!campaign) return { open: undefined, click: undefined };
  const fromAnalytics = campaignRates(campaign, analytics);
  const fromRow = rowRates(campaign);
  return {
    open: fromAnalytics.open ?? fromRow.open,
    click: fromAnalytics.click ?? fromRow.click,
  };
}

/** The most recent OTHER sent campaign with the SAME channel mix. */
export function findPrevSameMix(
  campaign: Campaign | undefined,
  all: Campaign[]
): Campaign | undefined {
  if (!campaign) return undefined;
  const mix = channelMixKey(campaign);
  return all
    .filter(
      (c) =>
        c.id !== campaign.id &&
        SENT_STATUSES.has(c.status) &&
        channelMixKey(c) === mix
    )
    .sort(newestFirst)[0];
}

/**
 * Only the channels this campaign actually used. What was sent beats the label:
 * a campaign labelled in-app that sent only email shows its email funnel.
 */
export function resolveChannels(
  campaign: Campaign | undefined,
  analytics: CampaignAnalytics | undefined
): DetailChannels {
  const emailSent =
    (analytics?.email?.sent ?? 0) > 0 || (analytics?.email?.delivered ?? 0) > 0;
  const inappSent =
    (analytics?.inapp?.sent ?? 0) > 0 || (analytics?.inapp?.delivered ?? 0) > 0;
  if (emailSent || inappSent) return { email: emailSent, inapp: inappSent };
  const chans = campaign?.channelsUsed ?? [];
  if (chans.length > 0) {
    return {
      email: chans.includes("email"),
      inapp: chans.some((c) => c !== "email"),
    };
  }
  const usesEmail = campaign ? campaignUsesEmail(campaign) : true;
  return { email: usesEmail, inapp: !usesEmail };
}

/** The current campaign followed by up to four most recent other sent ones. */
export function comparisonRows(current: Campaign, all: Campaign[]): Campaign[] {
  const others = all
    .filter((c) => c.id !== current.id && SENT_STATUSES.has(c.status))
    .sort(newestFirst)
    .slice(0, COMPARISON_LIMIT);
  return [current, ...others];
}
