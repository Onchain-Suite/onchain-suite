import type {
  CampaignChannel,
  CampaignFormData,
} from "@/campaigns/validations";

type FormField = keyof CampaignFormData;

/**
 * Step 2 validates the message fields of the selected channel. Mirrors the
 * per-channel rules in `campaignFormSchema`'s superRefine: a field the schema
 * can flag for a channel must be listed here, or Continue lets an incomplete
 * message through (`wizard-steps.test.ts` checks this against the schema).
 */
const MESSAGE_FIELDS: Record<CampaignChannel, readonly FormField[]> = {
  email: ["emailSubject", "senderName", "senderEmail"],
  // Push has no sender identity; the subject is the notification title.
  "in-app-push": ["emailSubject"],
  telegram: ["telegramText", "telegramChannel"],
  discord: ["discordText", "discordChannelId", "discordMentionRoleId"],
  whatsapp: ["whatsappTemplateName"],
  sms: ["smsBody"],
  x: ["xText", "xDmText", "xThreadRest"],
  farcaster: [
    "farcasterText",
    "farcasterNotificationTitle",
    "farcasterNotificationBody",
    "farcasterNotificationUrl",
  ],
};

/** The fields each wizard step must validate before Continue. */
export function fieldsForStep(
  step: number,
  channel: CampaignChannel
): FormField[] {
  if (step === 1) return ["selectedAudiences"];
  if (step !== 2) return [];
  return [...MESSAGE_FIELDS[channel]];
}
