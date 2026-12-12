import type { IntelligenceNftAutoDetectResult } from "@/intelligence/contracts";

/**
 * The sentence under the NFT switch. `null` is "no explicit choice" (follows
 * the platform default). `undefined` means the setting is unknown (loading,
 * failed, no organization): there is no sentence, and it must not read as off.
 */
export function describeNftEnrichmentStatus(
  includeNfts: boolean | null | undefined
): string | undefined {
  if (includeNfts === undefined) return undefined;
  if (includeNfts === null) return "Following the platform default.";
  return includeNfts === true
    ? "On for this organization - NFT/vault holdings are included."
    : "Off for this organization - NFT/vault holdings are skipped.";
}

/** The toast after the switch was flipped, from the value the API echoed. */
export const describeNftEnrichmentSet = (includeNfts: boolean): string =>
  includeNfts
    ? "NFT enrichment on - vault/NFT holdings will be captured."
    : "NFT enrichment off - halves the on-chain cost per wallet.";

export interface NftAutoDetectToast {
  tone: "success" | "info";
  message: string;
}

/** What to tell the user after "Auto-detect" scanned the tracked contracts. */
export function describeNftAutoDetect(
  res: Pick<
    IntelligenceNftAutoDetectResult,
    "changed" | "nftStandardFound" | "contractsScanned"
  >
): NftAutoDetectToast {
  if (res.changed) {
    const standard = res.nftStandardFound?.toUpperCase();
    return {
      tone: "success",
      message: `Found a${standard ? ` ${standard}` : ""} contract - NFT enrichment enabled.`,
    };
  }
  if (res.nftStandardFound) {
    return {
      tone: "success",
      message: `Found a ${res.nftStandardFound.toUpperCase()} contract; your existing setting was kept.`,
    };
  }
  return {
    tone: "info",
    message: `Scanned ${res.contractsScanned} contract${
      res.contractsScanned === 1 ? "" : "s"
    } - no ERC-1155/721 (vault) token found.`,
  };
}
