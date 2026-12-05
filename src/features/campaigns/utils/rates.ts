import type { CampaignAnalytics } from "../campaigns.service";
import type { Campaign, CampaignStatus } from "../types/campaign";

/** Statuses that have actually sent, so they carry engagement rates. */
export const SENT_STATUSES = new Set<CampaignStatus>(["sent", "paused"]);

export const isFiniteRate = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const channelSent = (
  funnel: { sent?: number; delivered?: number } | undefined
): boolean =>
  (isFiniteRate(funnel?.sent) && (funnel?.sent ?? 0) > 0) ||
  (isFiniteRate(funnel?.delivered) && (funnel?.delivered ?? 0) > 0);

/**
 * True when the campaign sent over email.
 *
 * What actually went out beats the campaign's channel label. A GetOn campaign
 * labelled in-app (phone icon) had sent 9,973 emails and no pushes. The list row
 * counted the email events and showed 10.4%, while the header tiles trusted the
 * label, read the empty in-app funnel and showed 0.0%. The label is only a
 * fallback for when there are no analytics yet; with no label either, email is
 * the default.
 */
export const campaignUsesEmail = (
  campaign: Campaign,
  analytics?: CampaignAnalytics
) => {
  const emailSent = channelSent(analytics?.email);
  const inappSent = channelSent(analytics?.inapp);
  if (emailSent !== inappSent) return emailSent;
  const used =
    campaign.channelsUsed && campaign.channelsUsed.length > 0
      ? campaign.channelsUsed
      : ["email"];
  return used.some((c) => c === "email");
};

/**
 * Pick a rate honoring the channel the campaign actually used - prefer the email
 * funnel when it sent email, else the in-app funnel; fall back to the other
 * channel if the preferred one is missing.
 */
const pickRate = (
  preferEmail: boolean,
  emailRate: number | undefined,
  inappRate: number | undefined,
  analytics: CampaignAnalytics | undefined
): number | undefined => {
  // A channel that sent nothing has no rate. Its funnel still reports 0%, and
  // that 0 used to win over the channel that really carried the send.
  const email =
    analytics && channelSent(analytics.inapp) && !channelSent(analytics.email)
      ? undefined
      : emailRate;
  const inapp =
    analytics && channelSent(analytics.email) && !channelSent(analytics.inapp)
      ? undefined
      : inappRate;
  const primary = preferEmail ? email : inapp;
  const secondary = preferEmail ? inapp : email;
  if (isFiniteRate(primary)) return primary;
  if (isFiniteRate(secondary)) return secondary;
  return undefined;
};

export interface CampaignRatesResult {
  open: number | undefined;
  click: number | undefined;
}

/** One campaign's open + click rate (percent), or undefined per metric. */
export const campaignRates = (
  campaign: Campaign,
  analytics: CampaignAnalytics | undefined
): CampaignRatesResult => {
  const preferEmail = campaignUsesEmail(campaign, analytics);
  return {
    // Of-delivered first. An open rate measured against people who never
    // received the message is not a rate of anything, and it is what made the
    // campaigns list and a campaign's own detail page disagree (69.2% vs 52.9%
    // for the same send). The bare `openRate` is the deprecated of-sent value
    // and is kept only as a last resort for responses that predate the split.
    open: pickRate(
      preferEmail,
      analytics?.email?.openRateOfDelivered ??
        analytics?.email?.openRateOfAudience ??
        analytics?.email?.openRate,
      analytics?.inapp?.viewRate,
      analytics
    ),
    click: pickRate(
      preferEmail,
      analytics?.email?.clickRateOfDelivered ??
        analytics?.email?.clickRateOfAudience ??
        analytics?.email?.clickRate,
      analytics?.inapp?.clickRate,
      analytics
    ),
  };
};

const pickCount = (
  ...values: Array<number | undefined>
): number | undefined => {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value) && value > 0) {
      return value;
    }
  }
  return undefined;
};

/**
 * The denominator to weight this campaign's rate by: the delivered count of the
 * channel it used (falling back to sent, then the audience size). Undefined when
 * no count is available, in which case the aggregator weights it as 1.
 */
export const campaignRateWeight = (
  campaign: Campaign,
  analytics: CampaignAnalytics | undefined
): number | undefined => {
  const preferEmail = campaignUsesEmail(campaign, analytics);
  const primary = preferEmail ? analytics?.email : analytics?.inapp;
  const secondary = preferEmail ? analytics?.inapp : analytics?.email;
  return pickCount(
    primary?.delivered,
    primary?.sent,
    secondary?.delivered,
    secondary?.sent,
    campaign.recipients
  );
};

export interface WeightedRateEntry {
  rate: number | undefined;
  weight: number | undefined;
}

/**
 * Recipient-weighted mean of per-campaign rates: Σ(rate·weight) / Σweight. Since
 * rate = opens/delivered, weighting by delivered recovers the true pooled rate
 * (Σopens / Σdelivered) - the industry-standard open rate - while tolerating
 * campaigns that expose only a rate (they fall back to weight 1). Clamped to
 * [0, 100]; undefined when no campaign has a rate.
 */
export const weightedAverageRate = (
  entries: WeightedRateEntry[]
): number | undefined => {
  let weightedSum = 0;
  let totalWeight = 0;
  for (const { rate, weight } of entries) {
    if (!isFiniteRate(rate)) continue;
    const w = isFiniteRate(weight) && weight > 0 ? weight : 1;
    weightedSum += rate * w;
    totalWeight += w;
  }
  if (totalWeight === 0) return undefined;
  return Math.min(100, Math.max(0, weightedSum / totalWeight));
};

/**
 * Tooltip for a rate that is still settling. Says why there is no number yet
 * and, when the backend knows it, the time the rates will be shown.
 */
export function settlingTitle(ratesSettleAt: string | undefined): string {
  const base =
    "Shows 0% until about an hour after sending, once deliveries are confirmed and early automatic opens have settled.";
  const at = ratesSettleAt ? new Date(ratesSettleAt) : null;
  if (!at || Number.isNaN(at.getTime())) return base;
  const time = at.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${base} Ready at ${time}.`;
}

/**
 * The status pill for a list row. A "sent" campaign whose emails are still
 * leaving reads "Sending"; one still incomplete past the stale limit reads
 * "Partly sent". Everything else keeps its own status.
 */
export function displayStatus(
  campaign: Pick<Campaign, "status" | "sendProgress">
): CampaignStatus | "partly_sent" {
  if (campaign.status !== "sent" || !campaign.sendProgress)
    return campaign.status;
  if (campaign.sendProgress.state === "sending") return "sending";
  if (campaign.sendProgress.state === "partly_sent") return "partly_sent";
  return "sent";
}

/** "1,341 of 3,235 sent" while incomplete; nothing once everything has left. */
export function sendProgressLabel(
  campaign: Pick<Campaign, "status" | "sendProgress">
): string | null {
  const p = campaign.sendProgress;
  if (campaign.status !== "sent" || !p || p.state === "sent") return null;
  const fmt = (n: number) => n.toLocaleString("en-US");
  return `${fmt(p.sent)} of ${fmt(p.total)} sent`;
}
