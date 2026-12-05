import type {
  IntelligenceContactsEnrichmentBody,
  IntelligenceContactsEnrichmentEnqueueResponse,
  IntelligenceCreditMeter,
  IntelligenceEnrichmentStatus,
  IntelligenceEnrichProtocolBody,
  IntelligenceEnrichProtocolResponse,
  IntelligenceNftAutoDetectResult,
  IntelligenceWalletBatchEnrichmentBody,
  IntelligenceWalletBatchEnrichmentResponse,
  IntelligenceWalletEnrichAndWaitBody,
  IntelligenceWalletEnrichAndWaitResult,
  IntelligenceWalletEnrichmentBody,
  IntelligenceWalletEnrichmentEnqueueResponse,
  IntelligenceWalletEnrichmentMetricsResponse,
} from "./contracts";
import { request } from "./intelligence-http";

/** Intelligence API family: wallet/contact enrichment and credit meter calls. */
export const intelligenceEnrichmentService = {
  enqueueWalletEnrichment(
    body: IntelligenceWalletEnrichmentBody,
    orgId?: string
  ) {
    return request<IntelligenceWalletEnrichmentEnqueueResponse>(
      {
        method: "POST",
        url: "/intelligence/query/enrichment/wallets/enqueue",
        data: body,
      },
      orgId
    );
  },

  enqueueContactsEnrichment(
    body: IntelligenceContactsEnrichmentBody,
    orgId?: string
  ) {
    return request<IntelligenceContactsEnrichmentEnqueueResponse>(
      {
        method: "POST",
        url: "/intelligence/query/enrichment/contacts/enqueue",
        data: body,
      },
      orgId
    );
  },

  // Enrich a SELECTED set of wallets on ONE chain (e.g. tick the ADI wallets →
  // enrich on adi-mainnet). Targeted counterpart to enqueueContactsEnrichment,
  // which enriches the whole audience on one blanket chain.
  enqueueWalletBatchEnrichment(
    body: IntelligenceWalletBatchEnrichmentBody,
    orgId?: string
  ) {
    return request<IntelligenceWalletBatchEnrichmentResponse>(
      {
        method: "POST",
        url: "/intelligence/query/enrichment/wallets/enqueue-batch",
        data: body,
      },
      orgId
    );
  },

  getWalletEnrichmentMetrics(walletAddress: string, orgId?: string) {
    return request<IntelligenceWalletEnrichmentMetricsResponse>(
      {
        method: "GET",
        url: `/intelligence/query/enrichment/wallets/${walletAddress}`,
      },
      orgId
    );
  },

  // On-chain data credit meter (Alchemy). Agent + enrichment consume credits; SQL does not.
  getCredits(orgId?: string) {
    return request<IntelligenceCreditMeter>(
      { method: "GET", url: "/intelligence/query/credits" },
      orgId
    );
  },

  getEnrichmentStatus(orgId?: string) {
    return request<IntelligenceEnrichmentStatus>(
      { method: "GET", url: "/intelligence/query/enrichment/status" },
      orgId
    );
  },

  // NFT enrichment (ERC-1155/721 holdings) is per-org because it's ~half the
  // per-wallet cost - on only where a vault/LP contract makes it pay off.
  // includeNfts: true|false = explicit; null = follows the fleet default.
  getNftEnrichment(orgId?: string) {
    return request<{ includeNfts: boolean | null }>(
      { method: "GET", url: "/intelligence/query/enrichment/nft" },
      orgId
    );
  },

  setNftEnrichment(enabled: boolean, orgId?: string) {
    return request<{ includeNfts: boolean }>(
      {
        method: "PUT",
        url: "/intelligence/query/enrichment/nft",
        data: { enabled },
      },
      orgId
    );
  },

  // Scan the org's tracked contracts and auto-enable NFT if an ERC-1155/721
  // (vault) token is found.
  autoDetectNftEnrichment(orgId?: string) {
    return request<IntelligenceNftAutoDetectResult>(
      { method: "POST", url: "/intelligence/query/enrichment/nft/auto-detect" },
      orgId
    );
  },

  // Seed Intelligence tables from saved project-settings contracts (or the
  // provided ones). Discovers holders + enqueues per-wallet enrichment.
  // Refused up front with 402 REFRESH_EXCEEDS_CREDITS when re-enriching every
  // wallet could cost more Onchain credits than are left; `allowPartial: true`
  // runs it anyway, enriching wallets until the credits run out.
  enrichProtocol(body?: IntelligenceEnrichProtocolBody, orgId?: string) {
    return request<IntelligenceEnrichProtocolResponse>(
      {
        method: "POST",
        url: "/intelligence/query/enrichment/protocol",
        data: body ?? {},
      },
      orgId
    );
  },

  // Enrich one wallet and briefly wait for the row to land (button flow).
  enrichWalletAndWait(
    body: IntelligenceWalletEnrichAndWaitBody,
    orgId?: string
  ) {
    return request<IntelligenceWalletEnrichAndWaitResult>(
      {
        method: "POST",
        url: "/intelligence/query/enrichment/wallets/enqueue-and-wait",
        data: body,
      },
      orgId
    );
  },
};
