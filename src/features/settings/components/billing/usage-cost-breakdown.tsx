"use client";

import { UsageCostEnrichment } from "./usage-cost-enrichment";
import { UsageCostTable } from "./usage-cost-table";
import { usePricedUsage } from "@/settings/hooks/use-priced-usage";

/**
 * Itemised usage→cost breakdown for the current org: each meter's usage priced
 * at the rate card, a wallet-enrichment line (a subset of on-chain, shown for
 * visibility, not added to the total), and the period total. This is the piece
 * the billing page was missing - usage and cost finally in one place.
 */
export function UsageCostBreakdown() {
  const { data, isLoading } = usePricedUsage();

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-medium text-foreground">
          This period&rsquo;s cost
        </h3>
        {data ? (
          <span className="text-xs text-muted-foreground">{data.period}</span>
        ) : null}
      </div>
      <p className="mb-4 text-xs text-muted-foreground">
        What you&rsquo;ve used, priced at your rate card.
      </p>

      {isLoading ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Loading cost breakdown&hellip;
        </p>
      ) : !data ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Couldn&rsquo;t load the cost breakdown.
        </p>
      ) : (
        <>
          <UsageCostTable data={data} />
          {data.enrichment ? (
            <UsageCostEnrichment enrichment={data.enrichment} />
          ) : null}
        </>
      )}
    </div>
  );
}

export default UsageCostBreakdown;
