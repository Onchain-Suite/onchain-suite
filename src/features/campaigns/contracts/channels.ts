export type PushPlacement =
  "modal" | "banner" | "slide-in" | "inline" | "mobile-push";
export type PushTrigger = "wallet-connect" | "page-view" | "manual";
export type PushFrequency =
  "once-per-wallet" | "once-per-session" | "every-time" | "until-dismissed";
export type PushDelivery = "wait-for-connect" | "only-now";
export type PushExpiresDays = 3 | 7 | 14 | 30;
export type PushMaxPerSession = 1 | 2 | 3;

/**
 * The campaign's full in-app push Message-step object (docs/backend.md,
 * 2026-08-12). Saved via `PUT /campaigns/{id}` as `pushContent` (stored under
 * `channelsContent.inapp`), hydrated on `GET /campaigns/{id}`, and consumed by
 * `POST /campaigns/{id}/send-inapp` - `placement`/`accent`/`dismissible` ride
 * the emitted PUSH payload, `delivery`/`expiresDays` shape the queue + TTL,
 * `trigger`/`frequency`/`maxPerSession` are honored client-side by the SDK.
 * Backend drops `expiresDays`/`maxPerSession` unless
 * `delivery === "wait-for-connect"` and `placement !== "mobile-push"`.
 */
export interface CampaignPushContent {
  title: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
  placement?: PushPlacement;
  trigger?: PushTrigger;
  frequency?: PushFrequency;
  /** Accent color as `#RRGGBB`. */
  accent?: string;
  dismissible?: boolean;
  delivery?: PushDelivery;
  expiresDays?: PushExpiresDays;
  maxPerSession?: PushMaxPerSession;
}

export interface CampaignSendInAppResult {
  campaignRunId?: string;
  recipientCount?: number;
  deliveredNowCount?: number;
  skippedCount?: number;
  /** Echoes the persisted delivery mode used for this run. */
  delivery?: PushDelivery;
  /**
   * The campaign's status AFTER this call (docs/backend.md 2026-09-02). A real
   * send that reaches >=1 recipient flips it to `SENT`; a zero-recipient send is
   * a 200 with the status unchanged. Gate the "sent" UI on this / recipientCount,
   * never on a bare 200.
   */
  status?: string;
  /** ISO send time (event-derived); present once the campaign is `SENT`. */
  sentAt?: string | null;
  [key: string]: unknown;
}

/** Response of `POST /campaigns/:id/send-discord`. */
export interface DiscordSendResult {
  ok: boolean;
  messageId: string | null;
  channelId: string;
  reason?: string;
  crossposted?: boolean | null;
  crosspostReason?: string;
}

/** `channelsContent.whatsapp`: a pre-approved template and its language. */
export interface WhatsappContent {
  templateName: string;
  languageCode: string;
}

/**
 * Generic per-channel send result (WhatsApp / X / Farcaster). The dispatch
 * returns `ok:false` + a `message`/`reason` rather than throwing for a missing
 * connection or content, so callers gate the "sent" UI on `ok`/`sent`, not a
 * bare 200.
 */
export interface CampaignChannelSendResult {
  ok?: boolean;
  sent?: number;
  failed?: number;
  reachable?: number;
  skipped?: number;
  recipients?: number;
  messageId?: string | null;
  reason?: string;
  message?: string;
  status?: string;
  [key: string]: unknown;
}

// Type aliases, not interfaces: the bodies stay open to extra channel fields
// (`Record<string, unknown>`), which an interface cannot intersect.

/** Body of `PUT /campaigns/{id}/channels/discord/content`. */
export type CampaignDiscordContent = {
  text: string;
  channelId: string;
} & Record<string, unknown>;

/** Body of `PUT /campaigns/{id}/channels/x/content` (`dmText` and others ride along). */
export type CampaignXContent = { text: string } & Record<string, unknown>;
