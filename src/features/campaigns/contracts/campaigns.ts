import type { PresendResult } from "@/presend";

export interface ListCampaignsParams {
  page?: number;
  limit?: number;
  status?: string;
}

export interface CampaignCalendarItem {
  id: string;
  name: string;
  status?: string;
  scheduledFor?: string;
  sentAt?: string;
  [key: string]: unknown;
}

export interface CampaignValidateResult {
  valid: boolean;
  errors?: unknown[];
  /** Pre-send warns (`{ code, message, fix }`). They never make it invalid. */
  warnings?: unknown[];
  /** Full pre-send result. `mode: "legacy"` when the backend flag is off. */
  presend?: PresendResult;
  [key: string]: unknown;
}

export interface CampaignTypeItem {
  id: string;
  label?: string;
  [key: string]: unknown;
}
