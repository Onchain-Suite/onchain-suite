import { isNoDataError, request } from "./campaigns-request";
import type {
  CampaignChannelSendResult,
  CampaignDiscordContent,
  CampaignPushContent,
  CampaignSendInAppResult,
  CampaignXContent,
  ConnectionSummary,
  DiscordSendResult,
  WhatsappContent,
} from "./contracts";
import type { SmsContentResult } from "./sms/sms-content";

export const campaignsChannelsService = {
  /**
   * Save the campaign's in-app push variant (title/body/CTA). Stored under
   * `channelsContent.inapp` and auto-enables the INAPP channel; consumed by
   * sendInAppPush (docs/backend.md, PUT /campaigns/{id}).
   */
  setPushContent(id: string, push: CampaignPushContent, orgId?: string) {
    return request<unknown>(
      { method: "PUT", url: `/campaigns/${id}`, data: { pushContent: push } },
      orgId
    );
  },

  /**
   * Send the campaign's in-app push to its wallet-reachable audience
   * (docs/backend.md, POST /campaigns/{id}/send-inapp). Content precedence:
   * body overrides → saved `channelsContent.inapp` → the linked in-app
   * template. Immediate fan-out - there is no scheduled push send.
   */
  sendInAppPush(
    id: string,
    overrides?: Partial<CampaignPushContent>,
    orgId?: string
  ) {
    return request<CampaignSendInAppResult>(
      {
        method: "POST",
        url: `/campaigns/${id}/send-inapp`,
        data: overrides ?? {},
      },
      orgId
    );
  },

  /**
   * Save the campaign's Telegram text. Stored under `channelsContent.telegram`
   * (PUT /campaigns/{id}/channels/telegram/content); sent as DMs via dm-send.
   */
  setTelegramContent(id: string, data: object, orgId?: string) {
    return request<unknown>(
      {
        method: "PUT",
        url: `/campaigns/${id}/channels/telegram/content`,
        data,
      },
      orgId
    );
  },

  /**
   * Save the campaign's Discord broadcast (message + target channel id). Stored
   * under `channelsContent.discord` (PUT /campaigns/{id}/channels/discord/content);
   * consumed by sendDiscord.
   */
  setDiscordContent(
    id: string,
    content: CampaignDiscordContent,
    orgId?: string
  ) {
    return request<unknown>(
      {
        method: "PUT",
        url: `/campaigns/${id}/channels/discord/content`,
        data: content,
      },
      orgId
    );
  },

  // One channel post through the org's bot; see discord/discord-send.
  sendDiscord(id: string, orgId?: string) {
    return request<DiscordSendResult>(
      { method: "POST", url: `/campaigns/${id}/send-discord`, data: {} },
      orgId
    );
  },

  // WhatsApp: a pre-approved template (+ language), persisted via the generic
  // per-channel content route; sent per-contact to wallets with a bound number.
  setWhatsappContent(id: string, content: WhatsappContent, orgId?: string) {
    return request<unknown>(
      {
        method: "PUT",
        url: `/campaigns/${id}/channels/whatsapp/content`,
        data: content,
      },
      orgId
    );
  },
  sendWhatsApp(id: string, orgId?: string) {
    return request<CampaignChannelSendResult>(
      { method: "POST", url: `/campaigns/${id}/send-whatsapp`, data: {} },
      orgId
    );
  },

  // SMS: a single free-text body, persisted via the generic per-channel content
  // route; sent per-contact to wallets with an opted-in number.
  setSmsContent(id: string, content: SmsContentResult, orgId?: string) {
    return request<unknown>(
      {
        method: "PUT",
        url: `/campaigns/${id}/channels/sms/content`,
        data: content,
      },
      orgId
    );
  },
  sendSms(id: string, orgId?: string) {
    return request<CampaignChannelSendResult>(
      { method: "POST", url: `/campaigns/${id}/send-sms`, data: {} },
      orgId
    );
  },

  // X: a tweet (`text`) or, through the consent dialog, DMs (`dmText`).
  setXContent(id: string, data: CampaignXContent, orgId?: string) {
    return request<unknown>(
      { method: "PUT", url: `/campaigns/${id}/channels/x/content`, data },
      orgId
    );
  },
  sendX(id: string, orgId?: string) {
    return request<CampaignChannelSendResult>(
      { method: "POST", url: `/campaigns/${id}/send-x`, data: {} },
      orgId
    );
  },

  // Farcaster: a public cast or a Mini App notification (farcaster/farcaster-send).
  setFarcasterContent(id: string, data: object, orgId?: string) {
    return request<unknown>(
      {
        method: "PUT",
        url: `/campaigns/${id}/channels/farcaster/content`,
        data,
      },
      orgId
    );
  },
  sendFarcaster(id: string, orgId?: string) {
    return request<CampaignChannelSendResult>(
      { method: "POST", url: `/campaigns/${id}/send-farcaster`, data: {} },
      orgId
    );
  },

  /**
   * The org's connected channels/sources (GET /organization/connections), used
   * to gate which channels the wizard offers. 404 -> none connected yet.
   */
  getChannelConnections(orgId?: string) {
    return request<ConnectionSummary[]>(
      {
        method: "GET",
        url: `/organization/connections`,
        params: { kind: "channel" },
      },
      orgId
    )
      .then((rows) => (Array.isArray(rows) ? rows : []))
      .catch((e) => {
        if (isNoDataError(e)) return [] as ConnectionSummary[];
        throw e;
      });
  },
};
