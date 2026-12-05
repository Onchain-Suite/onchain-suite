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
