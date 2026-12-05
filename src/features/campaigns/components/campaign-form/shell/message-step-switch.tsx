"use client";

import { memo } from "react";
import type { UseFormReturn } from "react-hook-form";

import { DiscordMessageStep } from "@/campaigns/components/campaign-form/discord-message-step";
import type { VerifiedSenderOption } from "@/campaigns/components/campaign-form/email-message-form";
import { FarcasterMessageStep } from "@/campaigns/components/campaign-form/farcaster-message-step";
import { InAppMessageStep } from "@/campaigns/components/campaign-form/in-app-message-step";
import { MessageStepSkeleton } from "@/campaigns/components/campaign-form/shell/message-step-skeleton";
import { SmsMessageStep } from "@/campaigns/components/campaign-form/sms-message-step";
import { TelegramMessageStep } from "@/campaigns/components/campaign-form/telegram-message-step";
import { TemplateStep } from "@/campaigns/components/campaign-form/template-step";
import { WhatsAppMessageStep } from "@/campaigns/components/campaign-form/whatsapp-message-step";
import { XMessageStep } from "@/campaigns/components/campaign-form/x-message-step";
import type { ChannelFlags } from "@/campaigns/types/campaign-form";
import type { InAppReadiness } from "@/campaigns/utils/inapp-readiness";
import type { CampaignFormData } from "@/campaigns/validations";

interface MessageStepSwitchProps {
  form: UseFormReturn<CampaignFormData>;
  campaignId: string | undefined;
  flags: ChannelFlags;
  /** Hold the step until the campaign has hydrated: `channel` defaults to
   *  email and only flips once `getCampaign` resolves, so rendering early
   *  flashes the wrong composer on a cold reload of a push draft. */
  isHydrating: boolean;
  pushAppDomain: string;
  pushBrandMark: string;
  inAppReadiness: InAppReadiness;
  inAppReadinessLoading: boolean;
  verifiedSenderIdentities: VerifiedSenderOption[];
  senderIdentitiesLoading: boolean;
  canSendEmail: boolean;
}

/** Step 2: the composer for the campaign's channel. */
export const MessageStepSwitch = memo(function MessageStepSwitch({
  form,
  campaignId,
  flags,
  isHydrating,
  pushAppDomain,
  pushBrandMark,
  inAppReadiness,
  inAppReadinessLoading,
  verifiedSenderIdentities,
  senderIdentitiesLoading,
  canSendEmail,
}: MessageStepSwitchProps) {
  if (isHydrating) return <MessageStepSkeleton />;
  if (flags.isTelegram) return <TelegramMessageStep form={form} />;
  if (flags.isDiscord) return <DiscordMessageStep form={form} />;
  if (flags.isWhatsapp) return <WhatsAppMessageStep form={form} />;
  if (flags.isSms) return <SmsMessageStep form={form} />;
  if (flags.isX) return <XMessageStep form={form} />;
  if (flags.isFarcaster) return <FarcasterMessageStep form={form} />;
  if (flags.isPush) {
    return (
      <InAppMessageStep
        form={form}
        appDomain={pushAppDomain}
        brandMark={pushBrandMark}
        readiness={inAppReadiness}
        readinessLoading={inAppReadinessLoading}
      />
    );
  }
  return (
    <TemplateStep
      form={form}
      campaignId={campaignId}
      verifiedSenderIdentities={verifiedSenderIdentities}
      senderIdentitiesLoading={senderIdentitiesLoading}
      canSendEmail={canSendEmail}
    />
  );
});
