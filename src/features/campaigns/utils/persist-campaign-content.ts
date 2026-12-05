import { toPushContent } from "./push-content";
import { campaignsService } from "@/campaigns/campaigns.service";
import { discordContent } from "@/campaigns/discord/discord-content";
import { farcasterContent } from "@/campaigns/farcaster/farcaster-send";
import { smsContent } from "@/campaigns/sms/sms-content";
import { telegramContent } from "@/campaigns/telegram/telegram-content";
import type { CampaignFormData } from "@/campaigns/validations";
import { xContent } from "@/campaigns/x/x-content";

/**
 * Enable the channel before writing its content: the content route rejects
 * content for a channel not in channelsUsed, and a persist can run before the
 * launch-time ensureChannels. Idempotent, so the launch call stays a no-op.
 */
const ensureChannel = (
  campaignId: string,
  channel: "discord" | "whatsapp" | "sms" | "x" | "farcaster"
) =>
  campaignsService.ensureChannels(campaignId, [channel]).catch(() => undefined);

/**
 * Persist the final step's message + template so the saved campaign reflects
 * the current edits. Shared by the launch flow and the send-a-test control -
 * a test renders from saved content, so it must run before sendTest too, or
 * the test would use stale content.
 */
export const persistCampaignContent = async (
  campaignId: string,
  data: CampaignFormData
): Promise<void> => {
  // In-app push carries its own composer - persist the full notification
  // (placement + display/delivery settings) so the chosen format round-trips
  // and rides the send payload, instead of the email content/template.
  if (data.channel === "in-app-push") {
    await campaignsService.setPushContent(campaignId, toPushContent(data));
    return;
  }
  if (data.channel === "telegram") {
    // DMs, or one post in the client's channel → channelsContent.telegram.
    await campaignsService.setTelegramContent(
      campaignId,
      telegramContent(data)
    );
    return;
  }
  if (data.channel === "discord") {
    // Discord broadcast → channelsContent.discord.{text,channelId} (one post).
    await ensureChannel(campaignId, "discord");
    await campaignsService.setDiscordContent(campaignId, discordContent(data));
    return;
  }
  if (data.channel === "whatsapp") {
    // WhatsApp → an approved template name + language (not free text).
    await ensureChannel(campaignId, "whatsapp");
    await campaignsService.setWhatsappContent(campaignId, {
      templateName: (data.whatsappTemplateName ?? "").trim(),
      languageCode: (data.whatsappLanguageCode ?? "en_US").trim() || "en_US",
    });
    return;
  }
  if (data.channel === "sms") {
    // SMS → channelsContent.sms.body (free text, per-contact).
    await ensureChannel(campaignId, "sms");
    await campaignsService.setSmsContent(campaignId, smsContent(data));
    return;
  }
  if (data.channel === "x") {
    // X broadcast → channelsContent.x.text (one post).
    await ensureChannel(campaignId, "x");
    await campaignsService.setXContent(campaignId, xContent(data));
    return;
  }
  if (data.channel === "farcaster") {
    // A public cast or a Mini App notification → channelsContent.farcaster.
    await ensureChannel(campaignId, "farcaster");
    await campaignsService.setFarcasterContent(
      campaignId,
      farcasterContent(data)
    );
    return;
  }
  await campaignsService.updateContent(campaignId, {
    subject: data.emailSubject,
    previewText: data.previewText,
    // "" is meaningful: it clears the override so the campaign inherits the
    // identity's name and a correction in Settings flows through.
    senderName: data.senderName ?? "",
    senderEmail: data.senderEmail ?? "",
    senderIdentityId: data.senderIdentityId ?? null,
    replyToEmail: data.useReplyTo ? data.replyToEmail : undefined,
  });
  if (data.selectedTemplate && data.selectedTemplate.length > 0) {
    await campaignsService.setTemplate(campaignId, {
      templateId: data.selectedTemplate,
    });
  }
};
