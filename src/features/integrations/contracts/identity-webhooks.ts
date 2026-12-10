/*
 * Identity webhook contracts: a sign-in provider (Privy, Clerk, Fireblocks,
 * Para) posting user events to us as they happen, on top of the scheduled
 * sync. Types only (CLAUDE.md Section 15.2). Backend contract agreed
 * 2026-12-10, built in parallel; until it is deployed the GET 404s.
 */

/**
 * `GET` and `PUT /organization/connections/:connector/webhook`. The URL is
 * per org and connector; it exists before any secret is saved.
 */
export interface IdentityWebhook {
  /** Where the provider should post. Paste it into their dashboard. */
  url: string;
  /** A signing secret is stored. It is never sent back. */
  secretSet: boolean;
  /** ISO time of the last event that verified, or null before the first. */
  lastReceivedAt: string | null;
  /** The provider's event names to subscribe to, as their dashboard spells them. */
  events: string[];
}

/** `PUT /organization/connections/:connector/webhook` body. */
export interface IdentityWebhookSecretBody {
  /** The provider's signing secret (Privy and Clerk: `whsec_…`). */
  signingSecret: string;
}
