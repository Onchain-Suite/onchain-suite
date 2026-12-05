/**
 * Backend contracts for the audience overview and email-domain summary.
 *
 * Mirrors `docs/backend.md` audience section. Types only - no runtime code.
 */

/**
 * Company-vs-consumer email domain counts for the org
 * (GET /audience/email-domains/summary), classified server-side.
 * `withEmail = company + personal + disposable`;
 * `consumerDomain = personal + disposable`.
 */
export interface EmailDomainSummary {
  totalContacts: number;
  withEmail: number;
  companyDomain: number;
  consumerDomain: number;
  /** Every contact by kind; sums to `totalContacts`. Absent on an older backend. */
  byKind?: {
    company: number;
    personal: number;
    disposable: number;
    wallet_placeholder: number;
    invalid: number;
    unknown: number;
  };
  /** Contacts not yet stamped, classified for this answer. Diagnostic only. */
  classifiedOnTheFly?: number;
}

export interface AudienceOverview {
  total?: number;
  withWallet?: number;
  /** Contacts with a present, non-suppressed, non-risky email channel. */
  emailReachable?: number;
  /** Contacts reachable on in-app/wallet push (have a wallet). */
  pushReachable?: number;
  /** Contacts flagged `metadata.suppressed=true`. */
  suppressed?: number;
  /** Email-reachable contacts that have no wallet. */
  emailOnly?: number;
  avgHealth?: number;
  activeCount?: number;
  coolingCount?: number;
  coldCount?: number;
  updatedAt?: string;
  [key: string]: unknown;
}
