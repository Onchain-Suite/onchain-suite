import { memo } from "react";

/** How Estimated LTV uses fee rates and revenue events (static copy). */
export const RevenueEventsIntro = memo(function RevenueEventsIntro() {
  return (
    <div className="mb-4 space-y-1.5 rounded-xl border border-border/60 bg-background/40 p-4 text-sm text-muted-foreground">
      <p>
        Estimated LTV counts what each contact is worth to your project from two
        sources: fees on transfers to your contracts (set a fee rate on the
        Contracts card) and revenue reported on the events listed here.
      </p>
      <p>
        Until you set at least one of them, contacts show no LTV number. Fee
        rate changes apply at each wallet&apos;s next enrichment; revenue events
        apply immediately.
      </p>
      <p>
        Solana fees cannot be measured from on-chain data, so Solana projects
        should use revenue events. Swaps through an aggregator only count if the
        router contract is listed too.
      </p>
    </div>
  );
});
