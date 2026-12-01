/**
 * `GET/PUT /organization/settings/frequency-cap` (backend
 * `organization/settings/messaging-frequency-cap.ts`, `src/automations/API.md`
 * "Frequency caps", v2.5 2026-11-30). Enforced: a journey send that would
 * take a contact over the limit is skipped (`node_skipped`, reason
 * `frequency_cap_org`) and the journey carries on.
 *
 * Counts marketing sends only: journey email, in-app and Telegram steps, plus
 * campaign email. Campaigns count toward the limit but are never held back by
 * it. Transactional sends (`send_email` with `transactional: true`, and the
 * Email API) never count and are never held. Workers cache it for up to 60s.
 *
 * Replaces the older `/organization/settings/frequency` (`maxPerWeek`,
 * `minHoursBetween`), which nothing enforced.
 */
export interface FrequencyCapSettings {
  /** Default false: nothing is capped until a workspace turns it on. */
  enabled: boolean;
  /** 1-100, default 3. */
  maxPerContact: number;
  /** 1-90, a rolling window, default 7. */
  windowDays: number;
}

/** PUT body (OWNER/ADMIN). Every field optional; omitted keeps the stored value. */
export type UpdateFrequencyCapBody = Partial<FrequencyCapSettings>;
