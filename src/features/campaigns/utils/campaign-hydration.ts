import { getZonedDateTimeParts } from "@/lib/timezone";
import { isJsonObject } from "@/lib/utils";

import { readPushInto } from "./push-content";
import {
  CAMPAIGN_TYPES,
  SEND_OPTIONS,
} from "@/campaigns/constants/campaign-form";
import { restoreDiscord } from "@/campaigns/discord/discord-content";
import { smsFormValues } from "@/campaigns/sms/sms-content";
import { restoreTelegram } from "@/campaigns/telegram/telegram-content";
import { ALL_CONTACTS_SELECTION_ID } from "@/campaigns/utils/audience";
import { trackingToFormValues } from "@/campaigns/utils/tracking-payload";
import type { CampaignFormData } from "@/campaigns/validations";

export const asCampaignType = (
  value: unknown
): CampaignFormData["campaignType"] | undefined => {
  if (typeof value !== "string") return undefined;
  return CAMPAIGN_TYPES.has(value as CampaignFormData["campaignType"])
    ? (value as CampaignFormData["campaignType"])
    : undefined;
};

export const asSendOption = (
  value: unknown
): CampaignFormData["sendOption"] | undefined => {
  if (typeof value !== "string") return undefined;
  return SEND_OPTIONS.has(value as CampaignFormData["sendOption"])
    ? (value as CampaignFormData["sendOption"])
    : undefined;
};

/** The five loads a draft hydrates from, as `Promise.allSettled` returns them. */
export interface HydrationResults {
  campaign: PromiseSettledResult<unknown>;
  content: PromiseSettledResult<unknown>;
  audience: PromiseSettledResult<unknown>;
  tracking: PromiseSettledResult<unknown>;
  schedule: PromiseSettledResult<unknown>;
}

const fulfilledObject = (
  result: PromiseSettledResult<unknown>
): Record<string, unknown> | null =>
  result.status === "fulfilled" && isJsonObject(result.value)
    ? result.value
    : null;

/** `channelsContent[channel]` from the campaign, when it is an object. */
const savedChannel = (
  campaign: Record<string, unknown> | null,
  channel: string
): Record<string, unknown> | undefined => {
  const cc = campaign?.channelsContent;
  if (isJsonObject(cc) && isJsonObject(cc[channel])) return cc[channel];
  return undefined;
};

const toIds = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(String) : [];

function readCampaignInto(
  campaign: Record<string, unknown>,
  next: Partial<CampaignFormData>
): void {
  const { name: campaignName, type, templateId } = campaign;
  if (typeof campaignName === "string" && campaignName.length > 0) {
    next.campaignName = campaignName;
  }
  const campaignType = asCampaignType(type);
  if (campaignType) next.campaignType = campaignType;
  if (typeof templateId === "string") {
    next.selectedTemplate = templateId;
  }
}

function readEmailContentInto(
  content: Record<string, unknown>,
  next: Partial<CampaignFormData>
): void {
  const {
    subject,
    previewText,
    senderName,
    senderEmail,
    senderIdentityId,
    replyToEmail,
  } = content;
  if (typeof subject === "string" || subject === null) {
    next.emailSubject = String(subject ?? "");
  }
  if (typeof previewText === "string" || previewText === null) {
    next.previewText = String(previewText ?? "");
  }
  if (typeof senderName === "string" || senderName === null) {
    next.senderName = String(senderName ?? "");
  }
  if (typeof senderEmail === "string" || senderEmail === null) {
    next.senderEmail = String(senderEmail ?? "");
  }
  // Restore the LINK so reopening a draft keeps inheriting rather than
  // falling back to address matching.
  if (typeof senderIdentityId === "string" || senderIdentityId === null) {
    next.senderIdentityId = senderIdentityId ?? null;
  }
  if ("replyToEmail" in content) {
    const reply = typeof replyToEmail === "string" ? replyToEmail : "";
    next.replyToEmail = reply;
    next.useReplyTo = reply.length > 0;
  }
}

function readAudienceInto(
  audience: Record<string, unknown>,
  next: Partial<CampaignFormData>
): void {
  // GET /campaigns/{id}/audience returns { profileIds, segmentIds }.
  // Reading only listIds meant a saved contact selection never
  // hydrated, so reopening a campaign showed an empty audience - and
  // the next Continue saved that emptiness back over it. listIds is
  // kept purely as a fallback for anything persisted by older builds.
  const {
    all: allRaw,
    profileIds: profileIdsRaw,
    listIds: listIdsRaw,
    segmentIds: segmentIdsRaw,
  } = audience;
  if (allRaw === true) {
    // Saved as "send to everyone" - restore the sentinel selection.
    next.selectedAudiences = [ALL_CONTACTS_SELECTION_ID];
    return;
  }
  const profileIds = [...toIds(profileIdsRaw), ...toIds(listIdsRaw)];
  const segmentIds = toIds(segmentIdsRaw);
  if (profileIds.length || segmentIds.length) {
    next.selectedAudiences = Array.from(
      new Set([...profileIds, ...segmentIds])
    );
  }
}

function readScheduleInto(
  schedule: Record<string, unknown>,
  timezone: string,
  next: Partial<CampaignFormData>
): void {
  const { sendOption: sendOptionRaw, scheduleDate } = schedule;
  const sendOption = asSendOption(sendOptionRaw);
  if (sendOption) next.sendOption = sendOption;
  if (typeof scheduleDate !== "string") return;
  const parsed = new Date(scheduleDate);
  if (Number.isNaN(parsed.getTime())) return;
  const parts = getZonedDateTimeParts(parsed, timezone);
  next.timezone = timezone;
  next.scheduleDate = new Date(parts.year, parts.month - 1, parts.day);
  next.scheduleTime = `${String(parts.hour).padStart(2, "0")}:${String(
    parts.minute
  ).padStart(2, "0")}`;
}

/**
 * Turn the settled draft loads into the form values to reset to. Each channel
 * the saved campaign carries content for also flips `channel`, so a cold reload
 * lands on that channel's composer instead of the email one (the last matching
 * channel wins, as before).
 */
export function buildHydrationValues(
  results: HydrationResults,
  timezone: string
): Partial<CampaignFormData> {
  const next: Partial<CampaignFormData> = {};
  const campaign = fulfilledObject(results.campaign);
  const content = fulfilledObject(results.content);

  if (campaign) readCampaignInto(campaign, next);
  if (content) readEmailContentInto(content, next);

  // In-app push composer: restore the full notification (placement +
  // display/delivery settings) from the persisted `channelsContent.inapp`
  // (campaign) or the `push` mirror on the content endpoint, so reopening
  // a draft brings back the chosen format - not just title/body/CTA.
  const inappSource =
    savedChannel(campaign, "inapp") ??
    (content && isJsonObject(content.push) ? content.push : undefined);
  if (inappSource) {
    readPushInto(inappSource, next);
    // The campaign carries in-app content, so it's a push campaign.
    next.channel = "in-app-push";
  }

  // Telegram / Discord: restore text + channel from `channelsContent.<ch>` so
  // a reopened draft doesn't fall back to the email composer.
  const channelsContent =
    campaign && isJsonObject(campaign.channelsContent)
      ? campaign.channelsContent
      : undefined;
  const telegramSource = restoreTelegram(channelsContent?.telegram);
  if (telegramSource) {
    Object.assign(next, telegramSource);
    next.channel = "telegram";
  }

  const discordSource = restoreDiscord(channelsContent?.discord);
  if (discordSource) {
    Object.assign(next, discordSource);
    next.channel = "discord";
  }

  // WhatsApp: the approved template name + language.
  const whatsappSource = savedChannel(campaign, "whatsapp");
  if (whatsappSource) {
    if (typeof whatsappSource.templateName === "string")
      next.whatsappTemplateName = whatsappSource.templateName;
    if (
      typeof whatsappSource.languageCode === "string" &&
      whatsappSource.languageCode.trim().length > 0
    )
      next.whatsappLanguageCode = whatsappSource.languageCode;
    next.channel = "whatsapp";
  }

  // SMS: the saved body.
  const smsSource = savedChannel(campaign, "sms");
  if (smsSource) {
    Object.assign(next, smsFormValues(smsSource));
    next.channel = "sms";
  }

  const audience = fulfilledObject(results.audience);
  if (results.audience.status === "fulfilled") {
    readAudienceInto(audience ?? {}, next);
  }

  if (results.tracking.status === "fulfilled") {
    Object.assign(next, trackingToFormValues(results.tracking.value));
  }

  if (results.schedule.status === "fulfilled") {
    readScheduleInto(fulfilledObject(results.schedule) ?? {}, timezone, next);
  }

  return next;
}

export interface HydrationFlags {
  audienceOk: boolean;
  contentOk: boolean;
}

/** Writes need the specific loads they would overwrite to have succeeded, not
 *  merely settled. */
export function hydrationFlags(results: HydrationResults): HydrationFlags {
  return {
    audienceOk:
      results.audience.status === "fulfilled" &&
      results.tracking.status === "fulfilled",
    contentOk: results.content.status === "fulfilled",
  };
}
