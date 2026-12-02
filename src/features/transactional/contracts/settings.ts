/*
 * Wire contract for the transactional email settings (`/emails/settings`).
 * Mirrors the "Full transactional email on staging" brief, NEW 4 (2 Dec
 * 2026). Types only.
 */

/**
 * How long we keep what was sent. Bodies (and attachments) are sealed and
 * purged after `body_retention_days`; the log rows and their events after
 * `log_retention_days`. One-time code bodies always go after 24 hours.
 */
export interface EmailSettings {
  /** 1..30, default 30. */
  body_retention_days: number;
  /** 30..365, default 365. */
  log_retention_days: number;
}

/** `PATCH /emails/settings`. Either field may be left out. */
export type UpdateEmailSettingsInput = Partial<EmailSettings>;
