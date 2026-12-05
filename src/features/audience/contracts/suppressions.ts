/**
 * Backend contracts for the email suppression list.
 *
 * Mirrors `docs/backend.md` audience section. Types only - no runtime code.
 */

/** Normalized suppression reason enum (docs/backend.md 2026-08-19). */
export type SuppressionReason =
  | "hard_bounce"
  | "soft_bounce"
  | "complaint"
  | "unsubscribe"
  | "manual"
  | string;

/** One row from `GET /audience/suppressions`. */
export interface AudienceSuppression {
  contactId: string;
  email?: string;
  reason?: SuppressionReason;
  source?: string;
  suppressedAt?: string;
  detail?: string;
  [key: string]: unknown;
}

export interface AudienceSuppressionsResponse {
  items: AudienceSuppression[];
  total?: number;
  page?: number;
  limit?: number;
}
