/**
 * Backend contracts for the audience profile (contact) request shapes.
 *
 * Mirrors `docs/backend.md` audience section. Types only - no runtime code.
 */

/** Query of `GET /audience/profiles/{id}/activity`. */
export interface ProfileActivityParams {
  cursor?: string;
  limit?: number;
  types?: string;
  from?: string;
  to?: string;
}

/** Query of `GET /audience/profiles/{id}/emails`. */
export interface ProfileEmailParams {
  cursor?: string;
  limit?: number;
  from?: string;
  to?: string;
  campaignId?: string;
}

/** Query of `GET /audience/profiles/{id}/transactions`. */
export interface ProfileTransactionParams {
  chain?: string;
  cursor?: string;
  limit?: number;
  fromBlock?: number;
  toBlock?: number;
}

/** Query of `GET /audience/profiles/{id}/contract-activity`. */
export interface ProfileContractActivityParams {
  chain?: string;
  from?: string;
  to?: string;
  limit?: number;
}

/** Body of `POST /audience/profiles/{id}/enrich`. */
export interface EnrichProfileBody {
  chains?: string[];
  force?: boolean;
}

/**
 * Per-channel reachability flags on a profile row (docs/backend.md 2026-08-12).
 * Booleans set only from real signals (email/wallet presence, verified ZK
 * social bindings) - never a heuristic.
 */
export interface AudienceChannels {
  email?: boolean;
  inapp?: boolean;
  farcaster?: boolean;
  x?: boolean;
  telegram?: boolean;
  discord?: boolean;
}

/**
 * On-chain summary on a profile row. `portfolioValueUsd` is a cached USD value
 * (no live fetch); `lifetimeEth` is always null server-side today (no native
 * ETH balance is persisted). `lifetimeValueUsd` is accepted as an alias some
 * responses use for the USD lifetime figure.
 */
export interface AudienceOnchain {
  lifetimeEth?: number | null;
  portfolioValueUsd?: number | null;
  lifetimeValueUsd?: number | null;
}

export interface AudienceProfileWallet {
  address: string;
  chain?: string;
  isPrimary?: boolean;
}

/**
 * The contact metadata a profile row carries under `attributes`
 * (`include=attributes`). Only the keys the UI reads are named; the rest pass
 * through. `channels.email` stays true for an opted-out contact (checked on
 * staging 2026-12-10), so these flags are what say the send path skips them:
 * the backend's `unsendableReason` reads `suppressed` before
 * `emailUnsubscribed`.
 */
export interface AudienceProfileAttributes {
  /** Hard bounce, complaint or a manual suppression. */
  suppressed?: boolean;
  suppressedAt?: string;
  /** `"<eventType>:<detail>"`, e.g. `email.bounce:...`. */
  suppressedReason?: string;
  /** Set by the unsubscribe link. The address stays on the contact. */
  emailUnsubscribed?: boolean;
  emailUnsubscribedAt?: string;
  [key: string]: unknown;
}

export interface AudienceProfile {
  id: string;
  name?: string;
  email?: string;
  wallet?: string;
  walletAddress?: string;
  wallets?: AudienceProfileWallet[];
  status?: string;
  healthScore?: number;
  engagement?: string;
  tags?: string[] | Array<Record<string, unknown>>;
  attributes?: AudienceProfileAttributes;
  lastAction?: Record<string, unknown>;
  channels?: AudienceChannels;
  zkProtected?: boolean;
  onchain?: AudienceOnchain;
  [key: string]: unknown;
}

export interface ListProfilesParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: "verified" | "pending" | "unverified" | string;
  tag?: string;
  engagement?: "active" | "cooling" | "cold" | string;
  hasWallet?: boolean;
  sort?: "name" | "healthScore" | "lastActionAt" | string;
  direction?: "asc" | "desc" | string;
  include?: string;
}

/** `GET /audience/profiles`: array, `{ items }`, or `{ data, meta }` envelopes. */
export interface ListProfilesPage {
  items?: AudienceProfile[];
  data?: AudienceProfile[];
  meta?: unknown;
}

export type ListProfilesResponse = ListProfilesPage | AudienceProfile[];

/** `DELETE /audience/profiles` result. */
export interface DeleteAllProfilesResult {
  deleted?: number;
}

/** Bare `{ success }` result of the small profile mutations. */
export interface AudienceSuccessResult {
  success?: boolean;
}
