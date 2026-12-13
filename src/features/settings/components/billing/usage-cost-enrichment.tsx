import { formatCount, formatUsd } from "@/utils/number-format";

import type { PricedUsageResponse } from "@/billing/contracts";

export interface UsageCostEnrichmentProps {
  enrichment: PricedUsageResponse["enrichment"];
}

/** The wallet-enrichment line: a subset of on-chain, shown, not added up. */
export function UsageCostEnrichment({ enrichment }: UsageCostEnrichmentProps) {
  return (
    <div className="mt-4 rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground">
      <span className="font-medium text-foreground">
        {formatCount(enrichment.walletsEnriched)}
      </span>{" "}
      wallets enriched (~{formatUsd(enrichment.estCostUsd)} of the On-chain data
      line). {enrichment.note}
    </div>
  );
}
