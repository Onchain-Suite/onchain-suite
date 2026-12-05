import type { DefaultValues } from "react-hook-form";

import type {
  PushDelivery,
  PushExpiresDays,
  PushFrequency,
  PushMaxPerSession,
  PushPlacement,
  PushTrigger,
} from "@/campaigns/campaigns.service";
import type { List, Segment } from "@/campaigns/types";
import type { ChannelSendCopy } from "@/campaigns/types/campaign-form";
import type { CampaignFormData } from "@/campaigns/validations";
import { channelSetupHref } from "@/channels";

// Steps: 1 Audience & tracking → 2 Template & message → 3 Preview & send.
// Campaign name/type are collected up front in the create-campaign sheet.
// Preview has its own page so the rendered email gets room, alongside the
// campaign details and a send-a-test control.
export const TOTAL_STEPS = 3;

/** Domain verification is the email channel's setup (Integrations -> Channels). */
export const SENDER_VERIFICATION_HREF = channelSetupHref("email");

/** Autosave cadence for the draft. */
export const AUTOSAVE_INTERVAL_MS = 15_000;

/** The audience endpoint allows 3 req/10s; one retry waits out the window. */
export const AUDIENCE_RATE_LIMIT_WAIT_MS = 11_000;

export const CAMPAIGN_TYPES: ReadonlySet<CampaignFormData["campaignType"]> =
  new Set<CampaignFormData["campaignType"]>([
    "email-blast",
    "smart-sending",
    "newsletter",
    "promotional",
    "announcement",
    "automation",
  ]);

export const SEND_OPTIONS: ReadonlySet<CampaignFormData["sendOption"]> =
  new Set<CampaignFormData["sendOption"]>(["now", "schedule"]);

export const PUSH_PLACEMENTS: readonly PushPlacement[] = [
  "modal",
  "banner",
  "slide-in",
  "inline",
  "mobile-push",
];
export const PUSH_TRIGGERS: readonly PushTrigger[] = [
  "wallet-connect",
  "page-view",
  "manual",
];
export const PUSH_FREQUENCIES: readonly PushFrequency[] = [
  "once-per-wallet",
  "once-per-session",
  "every-time",
  "until-dismissed",
];
export const PUSH_DELIVERIES: readonly PushDelivery[] = [
  "wait-for-connect",
  "only-now",
];
export const PUSH_EXPIRES: readonly PushExpiresDays[] = [3, 7, 14, 30];
export const PUSH_MAXPER: readonly PushMaxPerSession[] = [1, 2, 3];
export const HEX_COLOR = /^#[0-9a-f]{6}$/i;
export const DEFAULT_PUSH_ACCENT = "#4f46e5";

/** Stable empties so memoized steps do not re-render on a fresh `[]`. */
export const EMPTY_LISTS: List[] = [];
export const EMPTY_SEGMENTS: Segment[] = [];

export const CAMPAIGN_FORM_DEFAULTS: DefaultValues<CampaignFormData> = {
  campaignName: "",
  campaignType: "email-blast",
  channel: "email",
  selectedAudiences: [],
  smartSending: true,
  smartSendingWindowHours: "",
  trackingParameters: true,
  sendToUnengaged: false,
  utmSource: "onchain_suite",
  utmMedium: "email",
  utmCampaign: "",
  utmTerm: "",
  utmContent: "",
  selectedTemplate: "",
  emailSubject: "",
  previewText: "",
  senderName: "",
  senderIdentityId: null,
  senderEmail: "",
  useReplyTo: true,
  replyToEmail: "",
  sendOption: "now",
  scheduleTime: "09:00",
  timezone: "UTC",
};

export const WHATSAPP_SEND_COPY: ChannelSendCopy = {
  sentSubject: "WhatsApp template",
  queued:
    "WhatsApp send queued. It goes out in the background to every opted-in wallet, so you can leave this page.",
  failedFallback:
    "WhatsApp send failed. Check the template is approved and WhatsApp is connected.",
  nobody:
    "Nobody was reached. WhatsApp only reaches wallets with a linked WhatsApp number - this audience has none yet.",
};

export const SMS_SEND_COPY: ChannelSendCopy = {
  sentSubject: "SMS",
  queued:
    "SMS send queued. It goes out in the background to every opted-in wallet, so you can leave this page.",
  failedFallback:
    "SMS send failed. Check your SMS sender is connected and verified.",
  nobody:
    "Nobody was reached. SMS only reaches wallets with an opted-in number - this audience has none yet.",
};

export const MOBILE_PUSH_NOT_READY =
  "Mobile push isn't set up. Add an APNs (iOS) or FCM (Android) credential in Settings → Integrations before sending.";
export const INAPP_PUSH_NOT_READY =
  "In-app push isn't set up. Install the web SDK key and allow-list your dApp origin in Settings → Integrations before sending.";
export const INAPP_PUSH_NOBODY =
  "Nobody was reached. In-app push only reaches contacts with a connected wallet - this audience has none. Pick a wallet-reachable audience and try again.";
