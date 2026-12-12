"use client";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

import { SettingsCard } from "@/settings/components/settings-card";
import { useNftEnrichment } from "@/settings/hooks/use-nft-enrichment";

/**
 * Per-org NFT-enrichment control. NFT holdings (ERC-1155 vault shares, ERC-721
 * positions) are ~half the per-wallet on-chain cost, so they run only where they
 * pay off. "Auto-detect" scans the org's tracked contracts and flips this on when
 * a vault/NFT token is found; the switch is the manual override.
 */
export function NftEnrichmentCard() {
  const nft = useNftEnrichment();

  return (
    <SettingsCard
      title="NFT & vault enrichment"
      description="Capture ERC-1155 (vault shares) and ERC-721 holdings during wallet enrichment. Off by default because it roughly doubles the on-chain cost per wallet - turn it on for projects whose vaults or positions are NFTs."
      action={
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-lg"
            disabled={nft.isDetecting || !nft.hasOrg}
            onClick={nft.autoDetect}
          >
            {nft.isDetecting ? "Scanning…" : "Auto-detect"}
          </Button>
          <Switch
            checked={nft.enabled}
            disabled={nft.busy || !nft.hasOrg}
            onCheckedChange={nft.setEnabled}
            aria-label="Toggle NFT enrichment"
          />
        </div>
      }
    >
      <p className="text-sm text-muted-foreground">
        {nft.statusText} Auto-detect scans your tracked contracts and enables
        this when it finds an ERC-1155 or ERC-721 token.
      </p>
    </SettingsCard>
  );
}

export default NftEnrichmentCard;
