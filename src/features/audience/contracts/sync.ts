import type { AudienceJobState } from "./imports";

/**
 * Backend contracts for the wallet-sync job (`/audience/sync`).
 *
 * Types only - no runtime code.
 */

/** `GET /audience/sync` - wallet-sync job status (two phases). */
export interface AudienceSyncStatus {
  jobId?: string;
  state?: AudienceJobState | string;
  progress?: number;
  totalWallets?: number;
  dispatch?: Record<string, unknown>;
  enrichment?: Record<string, unknown>;
  outcome?: string;
  [key: string]: unknown;
}
