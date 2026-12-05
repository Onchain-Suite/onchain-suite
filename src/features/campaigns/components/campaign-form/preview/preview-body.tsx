"use client";

import { InAppPreview } from "@/campaigns/components/campaign-form/in-app-message-step";
import { DiscordMockup } from "@/campaigns/components/campaign-form/preview/discord-mockup";
import { EmailPreviewFrame } from "@/campaigns/components/campaign-form/preview/email-preview-frame";
import { MissingCampaignId } from "@/campaigns/components/campaign-form/preview/missing-campaign-id";
import { PreviewEmpty } from "@/campaigns/components/campaign-form/preview/preview-empty";
import { PreviewError } from "@/campaigns/components/campaign-form/preview/preview-error";
import { PreviewLoading } from "@/campaigns/components/campaign-form/preview/preview-loading";
import { SmsMockup } from "@/campaigns/components/campaign-form/preview/sms-mockup";
import { TelegramMockup } from "@/campaigns/components/campaign-form/preview/telegram-mockup";
import { WhatsAppMockup } from "@/campaigns/components/campaign-form/preview/whatsapp-mockup";
import { DEFAULT_PUSH_ACCENT } from "@/campaigns/constants/campaign-form";
import type { useCampaignPreview } from "@/campaigns/hooks/use-campaign-preview";
import type { ChannelFlags } from "@/campaigns/types/campaign-form";
import type { CampaignFormData } from "@/campaigns/validations";

interface PreviewBodyProps {
  values: CampaignFormData;
  flags: ChannelFlags;
  campaignId: string;
  preview: ReturnType<typeof useCampaignPreview>;
  appDomain?: string;
  brandMark?: string;
}

/** The framed preview: the channel's mock-up, or the rendered email. */
export function PreviewBody({
  values,
  flags,
  campaignId,
  preview,
  appDomain,
  brandMark,
}: PreviewBodyProps) {
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-border">
      {!campaignId ? (
        <MissingCampaignId />
      ) : flags.isTelegram ? (
        <TelegramMockup text={values.telegramText} />
      ) : flags.isDiscord ? (
        <DiscordMockup
          text={values.discordText}
          channelId={values.discordChannelId}
        />
      ) : flags.isWhatsapp ? (
        <WhatsAppMockup
          templateName={values.whatsappTemplateName}
          languageCode={values.whatsappLanguageCode}
        />
      ) : flags.isSms ? (
        <SmsMockup body={values.smsBody} />
      ) : flags.isPush ? (
        <div className="bg-muted/20 p-3">
          <InAppPreview
            placement={values.pushPlacement ?? "modal"}
            title={values.emailSubject ?? ""}
            body={values.pushBody ?? ""}
            ctaLabel={values.pushCtaLabel ?? ""}
            accent={values.pushAccent ?? DEFAULT_PUSH_ACCENT}
            dismissible={values.pushDismissible ?? true}
            domain={appDomain}
            brandMark={brandMark}
          />
        </div>
      ) : preview.isLoading ? (
        <PreviewLoading />
      ) : preview.isError ? (
        <PreviewError
          message={preview.errorMessage}
          onRetry={preview.refetch}
        />
      ) : preview.html.trim().length > 0 ? (
        // The email fills the preview column so it reads as the message
        // itself; scroll within the framed area for tall templates.
        <div className="overflow-auto bg-muted/20 p-3">
          <div className="mx-auto w-full overflow-hidden rounded-xl border border-border shadow-sm">
            <EmailPreviewFrame html={preview.html} />
          </div>
        </div>
      ) : (
        <PreviewEmpty />
      )}
    </div>
  );
}
