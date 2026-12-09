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
  /**
   * Draft T5 (migration/transactional-api-draft.md). Absent until the backend
   * serves it; the switch is shown only then. Default false: transactional
   * mail is judged on delivery, and tracked links can look suspicious.
   */
  track_opens_clicks?: boolean;
  /** Draft T5: live keys are checked and logged, and nothing is sent. */
  sandbox?: boolean;
}

/** `PATCH /emails/settings`. Any field may be left out. */
export type UpdateEmailSettingsInput = Partial<EmailSettings>;

/**
 * `GET /emails/simulator` (draft T6): addresses that act out an outcome
 * without reaching anyone, from test and live keys alike.
 */
export interface SimulatorAddresses {
  delivered: string;
  bounced: string;
  complained: string;
  suppressed: string;
}
