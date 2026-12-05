import { isJsonObject } from "@/lib/utils";

import type { Campaign, CampaignSendProgress } from "../types/campaign";

const campaignTypes = new Set<Campaign["type"]>([
  "email-blast",
  "smart-sending",
  "newsletter",
  "promotional",
  "announcement",
  "automation",
]);
const campaignStatuses = new Set<Campaign["status"]>([
  "draft",
  "scheduled",
  "sending",
  "sent",
  "paused",
  "failed",
]);

const isCampaignType = (value: unknown): value is Campaign["type"] =>
  typeof value === "string" && campaignTypes.has(value as Campaign["type"]);

const isCampaignStatus = (value: unknown): value is Campaign["status"] =>
  typeof value === "string" &&
  campaignStatuses.has(value as Campaign["status"]);

const apiCampaignTypeFromUi: Record<Campaign["type"], string> = {
  "email-blast": "EMAIL_BLAST",
  "smart-sending": "SMART_SENDING",
  newsletter: "NEWSLETTER",
  promotional: "PROMOTIONAL",
  announcement: "ANNOUNCEMENT",
  automation: "AUTOMATION",
};

const uiCampaignTypeFromApi: Record<string, Campaign["type"]> =
  Object.fromEntries(
    Object.entries(apiCampaignTypeFromUi).map(([ui, api]) => [
      api,
      ui as Campaign["type"],
    ])
  ) as Record<string, Campaign["type"]>;

const apiCampaignStatusFromUi: Record<Campaign["status"], string> = {
  draft: "DRAFT",
  scheduled: "SCHEDULED",
  sending: "SENDING",
  sent: "SENT",
  paused: "PAUSED",
  failed: "FAILED",
};

const uiCampaignStatusFromApi: Record<string, Campaign["status"]> =
  Object.fromEntries(
    Object.entries(apiCampaignStatusFromUi).map(([ui, api]) => [
      api,
      ui as Campaign["status"],
    ])
  ) as Record<string, Campaign["status"]>;

const normalizeApiEnumKey = (value: string) =>
  value.trim().toUpperCase().replaceAll("-", "_");

export const toUiCampaignType = (
  value: unknown
): Campaign["type"] | undefined => {
  if (isCampaignType(value)) return value;
  if (typeof value !== "string") return undefined;
  return uiCampaignTypeFromApi[normalizeApiEnumKey(value)];
};

export const toUiCampaignStatus = (
  value: unknown
): Campaign["status"] | undefined => {
  if (isCampaignStatus(value)) return value;
  if (typeof value !== "string") return undefined;
  return uiCampaignStatusFromApi[normalizeApiEnumKey(value)];
};

export const toApiCampaignType = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  if (isCampaignType(value)) return apiCampaignTypeFromUi[value];
  const normalized = normalizeApiEnumKey(value);
  return uiCampaignTypeFromApi[normalized] ? normalized : undefined;
};

export const toApiCampaignStatus = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  if (isCampaignStatus(value)) return apiCampaignStatusFromUi[value];
  const normalized = normalizeApiEnumKey(value);
  return uiCampaignStatusFromApi[normalized] ? normalized : undefined;
};

const toFiniteNumber = (value: unknown): number | undefined => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
};

/**
 * Recipient count for a campaign row - never NaN.
 *
 * The backend's `recipients` field is untyped (`recipients?: any` per
 * docs/backend.md `POST /campaigns`) and may be a count, a numeric string, an
 * explicit selection (`{ wallets: [...] }` / an array), or absent. Coercing it
 * with `Number(...)` produced NaN for object shapes, which rendered as "NaN"
 * in the Recipients column. Resolution order:
 *  1. numeric `recipients` / `recipientCount` / `totalRecipients` /
 *     `audienceCount` on the row,
 *  2. the length of an explicit recipients selection,
 *  3. for sent campaigns, the analytics sent count when the row already
 *     embeds it (no extra per-row fetches),
 *  4. otherwise `undefined` - the UI renders an em dash.
 */
const toRecipientCount = (
  obj: Record<string, unknown>,
  status: Campaign["status"]
): number | undefined => {
  const direct =
    toFiniteNumber(obj.recipients) ??
    toFiniteNumber(obj.recipientCount) ??
    toFiniteNumber(obj.totalRecipients) ??
    toFiniteNumber(obj.audienceCount);
  if (direct !== undefined) return direct;

  if (Array.isArray(obj.recipients)) return obj.recipients.length;
  if (isJsonObject(obj.recipients) && Array.isArray(obj.recipients.wallets)) {
    return obj.recipients.wallets.length;
  }

  if (status === "sent" && isJsonObject(obj.analytics)) {
    const email = isJsonObject(obj.analytics.email)
      ? obj.analytics.email
      : undefined;
    const totals = isJsonObject(obj.analytics.totals)
      ? obj.analytics.totals
      : undefined;
    const sent =
      (email ? toFiniteNumber(email.sent) : undefined) ??
      (totals ? toFiniteNumber(totals.messagesSent) : undefined);
    if (sent !== undefined) return sent;
  }

  return undefined;
};

/**
 * Human-readable audience labels (tags / lists / segments) for the list's
 * Recipients column, pulled from whatever shape the row carries - no extra
 * per-row fetches. Unknown shapes just yield an empty list (count fallback).
 */
const toAudienceLabels = (obj: Record<string, unknown>): string[] => {
  const labels: string[] = [];
  const push = (value: unknown) => {
    if (typeof value === "string" && value.trim().length > 0) {
      labels.push(value.trim());
    } else if (isJsonObject(value)) {
      const name = value.name ?? value.label ?? value.title;
      if (typeof name === "string" && name.trim().length > 0) {
        labels.push(name.trim());
      }
    }
  };
  const pushAll = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(push);
  };

  // "Send to everyone" campaigns carry no segment/list/tag names, so they'd
  // otherwise show blank. When the row signals an all-audience target, show a
  // single clear "All contacts" label instead. (Backend must expose one of
  // these flags on the campaign list row - see docs/campaigns-data-and-suppression.md.)
  const rec = isJsonObject(obj.recipients) ? obj.recipients : undefined;
  const lower = (v: unknown) => (typeof v === "string" ? v.toLowerCase() : "");
  const isAllAudience =
    obj.all === true ||
    obj.allContacts === true ||
    obj.audienceAll === true ||
    lower(obj.audienceType) === "all" ||
    rec?.all === true ||
    lower(rec?.type) === "all";
  if (isAllAudience) return ["All contacts"];

  pushAll(obj.audience);
  pushAll(obj.tags);
  pushAll(obj.tagNames);
  pushAll(obj.lists);
  pushAll(obj.listNames);
  pushAll(obj.segments);
  pushAll(obj.segmentNames);
  if (isJsonObject(obj.recipients)) {
    pushAll(obj.recipients.tags);
    pushAll(obj.recipients.lists);
    pushAll(obj.recipients.segments);
  }

  return [...new Set(labels)];
};

export const toCampaign = (raw: unknown): Campaign => {
  const obj = isJsonObject(raw) ? raw : {};
  const createdAt = obj.createdAt
    ? new Date(String(obj.createdAt))
    : new Date();
  const scheduledFor = obj.scheduledFor
    ? new Date(String(obj.scheduledFor))
    : undefined;
  const sentAt = obj.sentAt ? new Date(String(obj.sentAt)) : undefined;
  const type = toUiCampaignType(obj.type) ?? "email-blast";
  const status = toUiCampaignStatus(obj.status) ?? "draft";

  return {
    id: String(obj.id ?? ""),
    name: String(obj.name ?? obj.title ?? "Untitled"),
    type,
    status,
    subject: String(obj.subject ?? ""),
    audience: toAudienceLabels(obj),
    recipients: toRecipientCount(obj, status),
    delivered: toFiniteNumber(obj.delivered),
    // Rates are already percentages; map every variant the row may carry. The
    // deprecated openRate/clickRate are aliases of the of-audience pair, so fall
    // back to them for the of-audience fields.
    openRateOfAudience:
      toFiniteNumber(obj.openRateOfAudience) ?? toFiniteNumber(obj.openRate),
    clickRateOfAudience:
      toFiniteNumber(obj.clickRateOfAudience) ?? toFiniteNumber(obj.clickRate),
    openRateOfDelivered: toFiniteNumber(obj.openRateOfDelivered),
    clickRateOfDelivered: toFiniteNumber(obj.clickRateOfDelivered),
    ratesSettling: obj.ratesSettling === true,
    ratesSettleAt:
      typeof obj.ratesSettleAt === "string" ? obj.ratesSettleAt : undefined,
    sendProgress: toSendProgress(obj.sendProgress),
    opens: toFiniteNumber(obj.opens),
    // `clicks` is now unique clickers; `totalClicks` is event volume.
    clicks: toFiniteNumber(obj.clicks),
    totalClicks: toFiniteNumber(obj.totalClicks),
    openRate: obj.openRate !== undefined ? Number(obj.openRate) : undefined,
    clickRate: obj.clickRate !== undefined ? Number(obj.clickRate) : undefined,
    channelsUsed: Array.isArray(obj.channelsUsed)
      ? obj.channelsUsed.map(String)
      : undefined,
    // Preserve the raw per-channel content so the wizard can hydrate the in-app
    // push composer (`channelsContent.inapp`) on reopen - the normalized fields
    // above don't carry it.
    channelsContent: isJsonObject(obj.channelsContent)
      ? obj.channelsContent
      : undefined,
    createdAt,
    scheduledFor,
    sentAt,
  };
};

/** The list row's send progress, or undefined when absent or malformed. */
export function toSendProgress(
  value: unknown
): CampaignSendProgress | undefined {
  if (!value || typeof value !== "object") return undefined;
  const v = value as Record<string, unknown>;
  const sent = Number(v.sent);
  const total = Number(v.total);
  const { state } = v;
  if (!Number.isFinite(sent) || !Number.isFinite(total) || total <= 0)
    return undefined;
  if (state !== "sending" && state !== "sent" && state !== "partly_sent")
    return undefined;
  return { sent: Math.min(Math.max(0, sent), total), total, state };
}
