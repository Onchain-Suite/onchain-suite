import type { CampaignFormData } from "@/campaigns/validations";

export interface OrganizationMemberPermissions {
  canManageMembers: boolean;
  canManageSenderIdentities: boolean;
  canEditCampaigns: boolean;
  canSendEmail: boolean;
  canLaunchCampaigns: boolean;
  canViewSettings: boolean;
}

export interface CurrentMemberAccess {
  id: string;
  email: string;
  roleLabel: string;
  isEnabled: boolean;
  permissions?: OrganizationMemberPermissions;
}

/** The channel the form is composing, as a set of booleans. */
export interface ChannelFlags {
  isPush: boolean;
  isTelegram: boolean;
  isDiscord: boolean;
  isWhatsapp: boolean;
  isSms: boolean;
  isX: boolean;
  isFarcaster: boolean;
  /**
   * Every non-email channel. Like in-app, these send with no email
   * sender/subject/inbox preview/schedule, so they share the non-email UI path.
   */
  isWallet: boolean;
}

export interface SessionUserRef {
  email?: string | null;
  id?: string | null;
}

/** The slice of a form's values the wizard summary rail reads. */
export interface WizardSummaryRow {
  label: string;
  value: string;
}

export interface WizardSummaryValues {
  campaignName: string;
  channel: string;
  sender: string;
  template: string;
  delivery: string;
}

/** Wire-agnostic outcome of the queue-style channel sends (WhatsApp, SMS). */
export interface ChannelSendCopy {
  /** Subject of the success toast: "<sentSubject> sent to N wallets." */
  sentSubject: string;
  queued: string;
  failedFallback: string;
  nobody: string;
}

export type CampaignFormChannel = CampaignFormData["channel"];
