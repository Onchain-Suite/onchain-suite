/**
 * Google Ads lead form webhook (docs/backend.md, 2026-12-12). Types only.
 * Google posts each lead to the workspace URL with the key in `google_key`.
 */

/** The workspace's webhook. `GET` answers null before one is created. */
export interface LeadAdsEndpoint {
  /** Paste into Google Ads as the Webhook URL. */
  url: string;
  /** Paste into Google Ads as the Key; Google sends it back on every lead. */
  key: string;
  createdAt: string;
  lastDeliveryAt: string | null;
  /** Real leads received, test data not counted. */
  deliveries: number;
  /** When Google's "Send test data" last reached us. */
  lastTestAt: string | null;
}

/** `DELETE /organization/integrations/google-lead-ads/endpoint`. */
export interface LeadAdsEndpointDeleted {
  ok: true;
}

/** One lead form Google has sent from, and where its leads go. */
export interface LeadAdsForm {
  formId: string;
  /** Always null today: Google does not send it with the lead (2026-12-12). */
  campaignName: string | null;
  lastLeadAt: string | null;
  leads: number;
  /** The list new leads join; null adds them to no list. */
  listId: string | null;
  tags: string[];
}

/** `GET /organization/integrations/google-lead-ads/forms`. */
export interface LeadAdsFormList {
  forms: LeadAdsForm[];
}

/** `PUT /organization/integrations/google-lead-ads/forms/:formId` body. */
export interface LeadAdsFormBody {
  listId: string | null;
  tags: string[];
}
