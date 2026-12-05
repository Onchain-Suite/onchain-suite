import type {
  CampaignFormChannel,
  ChannelFlags,
} from "@/campaigns/types/campaign-form";

/** Which channel the form is composing, as booleans. `isWallet` covers every
 *  non-email channel; email and in-app keep `isWallet === isPush`. */
export function getChannelFlags(
  channel: CampaignFormChannel | undefined
): ChannelFlags {
  const isPush = channel === "in-app-push";
  const isTelegram = channel === "telegram";
  const isDiscord = channel === "discord";
  const isWhatsapp = channel === "whatsapp";
  const isSms = channel === "sms";
  const isX = channel === "x";
  const isFarcaster = channel === "farcaster";
  return {
    isPush,
    isTelegram,
    isDiscord,
    isWhatsapp,
    isSms,
    isX,
    isFarcaster,
    isWallet:
      isPush ||
      isTelegram ||
      isDiscord ||
      isWhatsapp ||
      isSms ||
      isX ||
      isFarcaster,
  };
}

/** "1 wallet" / "5 wallets" / "1 recipient" / "5 recipients". */
export function formatRecipientCount(count: number, isWallet: boolean): string {
  const noun = isWallet
    ? count === 1
      ? "wallet"
      : "wallets"
    : count === 1
      ? "recipient"
      : "recipients";
  return `${count.toLocaleString()} ${noun}`;
}

/** The "To" label: the live estimate, or a channel-appropriate placeholder. */
export function recipientLabel(
  estimate: number | null,
  isWallet: boolean
): string {
  if (estimate !== null) return formatRecipientCount(estimate, isWallet);
  return isWallet ? "Wallet-reachable contacts" : "Your selected audience";
}

/** Heading above the review step's preview pane. */
export function previewHeading(flags: ChannelFlags): string {
  return flags.isTelegram
    ? "Telegram preview"
    : flags.isDiscord
      ? "Discord preview"
      : flags.isWhatsapp
        ? "WhatsApp preview"
        : flags.isSms
          ? "SMS preview"
          : flags.isPush
            ? "Notification preview"
            : "Inbox preview";
}

/** Channel named in "<channel> always sends immediately." (non-email channels
 *  without their own name read as in-app push). */
export function immediateChannelName(flags: ChannelFlags): string {
  return flags.isTelegram
    ? "Telegram"
    : flags.isDiscord
      ? "Discord"
      : flags.isWhatsapp
        ? "WhatsApp"
        : flags.isSms
          ? "SMS"
          : "In-app push";
}
