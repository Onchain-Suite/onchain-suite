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
