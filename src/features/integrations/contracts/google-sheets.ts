/*
 * Google Sheets integration contracts. Types only (CLAUDE.md Section 15.2).
 */

/**
 * `GET /organization/integrations/google-sheets/config` (backend #1148,
 * 2026-12-09). The service account is not a secret: it is the identity Google
 * shows the sheet's owner when they share with it.
 */
export interface GoogleSheetsConfig {
  /** False when this deployment has no service account set up. */
  configured: boolean;
  /** Share the sheet with this address as Viewer. Null when not configured. */
  serviceAccountEmail: string | null;
}
