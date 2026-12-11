/*
 * Google Analytics 4 integration contracts. Types only (CLAUDE.md Section 15.2).
 */

/**
 * `GET /organization/integrations/ga4/service-account` (2026-12-10, read-only
 * since 2026-12-11) and `POST` on the same path (2026-12-11). The workspace's
 * own Google service account. The customer adds `email` as a Viewer on their
 * GA4 property and connects with no key file. OWNER/ADMIN only.
 *
 * GET only reads: a workspace with no account yet answers
 * `provisioned: false, email: null`. POST creates the account (the "Get your
 * access email" click) and answers the same shape. Google caps accounts per
 * project, so opening the form must not create one.
 */
export interface Ga4ServiceAccount {
  /** False when this server cannot mint workspace accounts. A 404 (route not
   *  deployed yet) reads the same, and the form asks for a key file. */
  available: boolean;
  /** True when the workspace already has its account, so `email` is set.
   *  False when it has none yet (POST creates it) or when unavailable.
   *  Optional: servers before 2026-12-11 omit it, and their GET creates the
   *  account and always answers an email. */
  provisioned?: boolean;
  /** Add this address as a Viewer on the property. Null when unavailable,
   *  and when the account is not provisioned yet. */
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
