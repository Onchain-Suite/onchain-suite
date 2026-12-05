import type { CampaignPushContent } from "./channels";

/** Response of `POST /campaigns/:id/send-test`. */
export interface CampaignSendTestResult {
  success?: boolean;
  messageId?: string;
  renderedAt?: string;
  htmlLength?: number;
  textLength?: number;
}

export interface CampaignTrackingSettings {
  smartSending: boolean;
  trackingParameters: boolean;
  /**
   * Optional per-campaign override of the Smart Sending suppression window
   * (integer 1–168). Omitted → the org setting applies
   * (`PUT /organization/settings/smart-sending`), then the platform 10h
   * default. Same resolution at send time and in the recipient estimate.
   */
  smartSendingWindowHours?: number;
  /**
   * Send to unengaged contacts too (backend `modules/sunset`, 2026-11-22).
   * Sunset is ON by default: contacts with no engagement in 180 days, or 11
   * delivered sends in a row without one, are skipped. `true` turns that off.
   * Send it on EVERY save: the backend treats an omitted key as `false`, so a
   * PUT without it silently switches an opted-out campaign back on.
   */
  sendToUnengaged?: boolean;
  /**
   * Read-only on `GET /campaigns/:id/tracking`: the effective sunset switch
   * (`!sendToUnengaged`). The PUT DTO never declared it, so writing it does
   * nothing.
   */
  applySunset?: boolean;
  /**
   * Campaign-authored UTM values. Since 2026-08-02 `trackingParameters: true`
   * already applies product defaults (`utm_source=onchainsuite`,
   * `utm_medium=email`, `utm_campaign=<id>`); anything here overrides them.
   */
  utm?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface CampaignContentMetadata {
  subject: string;
  previewText?: string;
  /**
   * DELIBERATE override of the sender display name. Empty means "inherit from
   * the linked identity", which is the default - so correcting a name in
   * Settings fixes every campaign that did not deliberately override it.
   * Sending a value here opts this campaign out of that.
   */
  senderName: string;
  senderEmail: string;
  replyToEmail?: string;
  /** Which verified identity this campaign sends as. Preferred over senderEmail. */
  senderIdentityId?: string | null;
  /** True when senderName is the identity's, not a per-campaign override. */
  senderNameInherited?: boolean;
  [key: string]: unknown;
}

export interface CampaignScheduleSettings {
  sendOption: "now" | "schedule";
  scheduleDate?: string;
  scheduleTime?: string;
  timezone?: string;
  [key: string]: unknown;
}

export interface CampaignEditorSession {
  editorUrl?: string;
  token?: string;
  expiresAt?: string;
  [key: string]: unknown;
}

export interface CampaignEditorContent {
  html?: string;
  json?: unknown;
  textVersion?: string;
  text?: string;
  assets?: unknown;
  /** In-app push variant; `null` clears it (POST /campaigns/{id}/editor/saved). */
  push?: CampaignPushContent | null;
  [key: string]: unknown;
}

export interface CampaignRenderRequest extends CampaignEditorContent {
  subject?: string;
  previewText?: string;
  senderName?: string;
  senderEmail?: string;
  replyToEmail?: string;
  to?: string;
  recipient?: unknown;
  contact?: unknown;
  audience?: unknown;
}

export interface CampaignRenderResponse extends CampaignEditorContent {
  id?: string;
  subject?: string;
  previewText?: string;
  senderName?: string;
  senderEmail?: string;
  replyToEmail?: string;
  missingFields?: string[];
  warnings?: string[];
  source?: {
    campaignId?: string;
    templateId?: string;
    renderedAt?: string;
    recipient?: unknown;
    [key: string]: unknown;
  };
}

/** Body of `PUT /campaigns/{id}/template`. */
export interface CampaignTemplateSelection {
  templateId: string;
}

/** Body of the send-test call: a render request plus the inbox to send to. */
export interface CampaignSendTestRequest extends CampaignRenderRequest {
  to: string;
}
