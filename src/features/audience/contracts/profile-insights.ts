/**
 * Backend contracts for the per-contact insight reads: health, churn, activity,
 * emails, transactions, contract activity and dapp stats.
 *
 * Mirrors `docs/backend.md` audience section. Types only - no runtime code.
 */

export interface AudienceProfileHealth {
  score: number;
  trend: "up" | "down" | "stable" | string;
  updatedAt: string;
  factors?: AudienceHealthFactor[];
}

/**
 * One signal behind the health score. The backend sends
 * `{ key, label, points, max, detail }` (audience.service computeHealth);
 * `value` / `weight` are the older shape this type used to assume, kept
 * optional so an older payload still renders. Every field may be missing on a
 * contact with no data, so nothing here is safe to print raw.
 */
export interface AudienceHealthFactor {
  key: string;
  label?: string;
  points?: number;
  max?: number;
  detail?: string;
  value?: number | string | null;
  weight?: number;
}

export interface AudienceProfileChurn {
  risk: "low" | "medium" | "high" | string;
  score: number;
  predictedLtvUsd?: number;
  updatedAt: string;
  explanation?: string[];
}

export interface AudienceProfileActivityEvent {
  id: string;
  type: string;
  title: string;
  description?: string;
  at: string;
  metadata?: Record<string, unknown>;
}

export interface AudienceProfileEmailEvent {
  id: string;
  campaignId: string;
  subject: string;
  status: "sent" | "opened" | "clicked" | "bounced" | string;
  sentAt: string;
  openedAt?: string | null;
  clickedAt?: string | null;
}

export interface AudienceProfileActivityPage {
  items: AudienceProfileActivityEvent[];
  nextCursor?: string;
}

export interface AudienceProfileEmailPage {
  items: AudienceProfileEmailEvent[];
  nextCursor?: string;
}

export interface AudienceProfileTransaction {
  hash: string;
  from: string;
  to: string;
  value: string;
  valueUsd?: number;
  asset?: string;
  blockNumber: number;
  blockTimestamp: string;
  status?: string;
  method?: string;
  contractAddress?: string;
  /** Chain identifier (e.g. `eth-mainnet`) when the backend includes it. */
  chain?: string;
}

export interface AudienceProfileContractActivityResponse {
  items: AudienceProfileContractActivity[];
  refreshedAt?: string;
}

export interface AudienceProfileContractActivity {
  contractAddress: string;
  contractName?: string;
  label?: string;
  volumeUsd?: number;
  txCount: number;
  /** Chain identifier (e.g. `eth-mainnet`) when the backend includes it. */
  chain?: string;
  /** ISO timestamp of the most recent interaction, when provided. */
  lastInteractionAt?: string;
}

export interface AudienceProfileDappStats {
  total_volume_usd: number;
  transactions_count: number;
  active_days: number;
}

/** `GET /audience/profiles/{id}/transactions`: a cursor page plus opaque meta. */
export interface AudienceProfileTransactionPage {
  items: AudienceProfileTransaction[];
  nextCursor?: string;
  meta?: Record<string, unknown>;
}
