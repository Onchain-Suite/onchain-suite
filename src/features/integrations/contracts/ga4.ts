/*
 * Google Analytics 4 integration contracts. Types only (CLAUDE.md Section 15.2).
 */

/**
 * `GET /organization/integrations/ga4/service-account` (2026-12-10). The
 * workspace's own Google service account, created on the first read. The
 * customer adds `email` as a Viewer on their GA4 property and connects with no
 * key file. OWNER/ADMIN only.
 */
export interface Ga4ServiceAccount {
  /** False when this server cannot mint workspace accounts. A 404 (route not
   *  deployed yet) reads the same, and the form asks for a key file. */
  available: boolean;
  /** Add this address as a Viewer on the property. Null when unavailable. */
  email: string | null;
  /** Why it is unavailable, when the server says. */
  reason: string | null;
}

/**
 * `PUT /organization/connections/ga4` body. Without `serviceAccountKey` the
 * server reads as the workspace account, and a failed verify names the email
 * that still needs adding.
 */
export interface Ga4ConnectionBody {
  propertyId: string;
  serviceAccountKey?: string;
  walletDimension?: string;
  lookbackDays?: string;
}
