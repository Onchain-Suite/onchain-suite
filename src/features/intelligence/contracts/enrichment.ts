/**
 * Backend contracts for the intelligence enrichment request shapes
 * (`docs/backend.md` intelligence section). Types only - no runtime code.
 */
import type { IntelligenceContractRef } from "./agent";

/** Chain-scoped enrichment request; `forceRefresh` re-enriches known rows. */
export interface IntelligenceChainEnrichmentBody {
  chain: string;
  forceRefresh?: boolean;
}

/** Body of `POST /intelligence/query/enrichment/wallets/enqueue`. */
export interface IntelligenceWalletEnrichmentBody extends IntelligenceChainEnrichmentBody {
  walletAddress: string;
}

/** Body of `POST /intelligence/query/enrichment/contacts/enqueue`. */
export interface IntelligenceContactsEnrichmentBody extends IntelligenceChainEnrichmentBody {
  limit?: number;
}

/** Wallet batch enrichment: each wallet on the given chain. */
export interface IntelligenceWalletBatchEnrichmentBody extends IntelligenceChainEnrichmentBody {
  walletAddresses: string[];
}

/** Enrich one wallet and wait briefly for the row to land. */
export interface IntelligenceWalletEnrichAndWaitBody extends IntelligenceWalletEnrichmentBody {
  timeoutMs?: number;
  pollMs?: number;
}

/** Result of enriching one wallet and waiting for it. */
export interface IntelligenceWalletEnrichAndWaitResult {
  ready: boolean;
  jobId?: string;
  walletAddress: string;
  chain: string;
  metric?: Record<string, unknown> | null;
}

/** Body of the protocol enrichment seed. */
export interface IntelligenceEnrichProtocolBody {
  contracts?: Array<Pick<IntelligenceContractRef, "chain" | "address">>;
  includeContacts?: boolean;
  limitPerContract?: number;
  forceRefresh?: boolean;
  allowPartial?: boolean;
}

/** One contract the protocol seed queued holders for. */
export interface IntelligenceEnrichedContract {
  chain: string;
  address: string;
  holdersEnqueued: number;
}

/** Result of NFT standard auto-detection across saved contracts. */
export interface IntelligenceNftAutoDetectResult {
  contractsScanned: number;
  nftStandardFound: "erc1155" | "erc721" | null;
  includeNfts: boolean | null;
  changed: boolean;
}

export type IntelligenceWalletEnrichmentEnqueueResponse = Record<
  string,
  unknown
>;

export type IntelligenceContactsEnrichmentEnqueueResponse = Record<
  string,
  unknown
>;

export interface IntelligenceWalletBatchEnrichmentResponse {
  queued: number;
  skipped: number;
  chain: string;
}

export type IntelligenceWalletEnrichmentMetricsResponse = Record<
  string,
  unknown
>;

/** On-chain data credit meter (Alchemy) - `GET /intelligence/query/credits`. */
export interface IntelligenceCreditMeter {
  period: string;
  used: number;
  limit: number;
  remaining: number;
  percent: number;
  warnAt?: number;
  status: "ok" | "warn" | "exceeded" | string;
}

/** Job counts of the enrichment queue. */
export interface IntelligenceEnrichmentQueueCounts {
  active: number;
  waiting: number;
  delayed: number;
  completed: number;
  failed: number;
}

/** Enrichment progress - `GET /intelligence/query/enrichment/status`. */
export interface IntelligenceEnrichmentStatus {
  /** Wallets enriched at least once (backend 2026-12-04: excludes never-enriched rows). */
  enrichedWallets: number;
  /** Every wallet with a metrics row, enriched or not. */
  trackedWallets?: number;
  lastEnrichedAt: string | null;
  queue: IntelligenceEnrichmentQueueCounts | null;
  /** Jobs in the SHARED enrichment queue (all workspaces); null without a queue. */
  pending: number | null;
  idle: boolean | null;
  queueScope?: "fleet";
}

/** Result of seeding enrichment from saved contracts. */
export interface IntelligenceEnrichProtocolResponse {
  contracts: IntelligenceEnrichedContract[];
  walletsEnqueued: number;
  contactsEnqueued: number;
}
