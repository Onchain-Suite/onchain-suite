"use client";

import {
  RefreshIcon,
  SparklesIcon as SparklesGlyph,
} from "@hugeicons/core-free-icons";
import { toast } from "sonner";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { useEnrichmentStatus } from "../hooks/use-enrichment-status";
import { useProtocolRefresh } from "../hooks/use-protocol-refresh";
import { RefreshExceedsCreditsDialog } from "./refresh-exceeds-credits-dialog";
import { hugeicon } from "@/shared/components/common/hugeicon";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");
const SparklesIcon = hugeicon(SparklesGlyph, "SparklesIcon");

const timeAgo = (iso: string | null): string => {
  if (!iso) return "never";
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "never";
  const secs = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (secs < 60) return "just now";
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
};

/**
 * Compact wallet/contract enrichment button (sits next to the credit meter).
 * Kicks off holder discovery + per-wallet enrichment from saved project-settings
 * contracts - this is what populates `user_onchain_metrics`, so SQL queries
 * return rows. Status is surfaced in the tooltip. Spends Onchain credits.
 */
export function EnrichmentControl() {
  const { status, awaiting, progressing, watch } = useEnrichmentStatus();

  const refresh = useProtocolRefresh({
    onStarted: (res, { allowPartial }) => {
      watch();
      // Show the audience total being enriched (the whole contact set), not
      // just the newly-discovered holders.
      const wallets = res?.contactsEnqueued ?? res?.walletsEnqueued ?? 0;
      toast.success(
        allowPartial
          ? "Refreshing as many wallets as your Onchain credits allow - updates shortly."
          : wallets > 0
            ? `Refreshing on-chain data for ${wallets.toLocaleString()} wallets - updates shortly.`
            : "Refresh started. Save contract addresses in Settings to seed more wallets."
      );
    },
  });

  const enriched = status?.enrichedWallets ?? 0;
  const busy = refresh.isPending || progressing;

  return (
    <TooltipProvider>
      <RefreshExceedsCreditsDialog
        message={refresh.overCreditsMessage}
        pending={refresh.isPending}
        onRefreshWhatFits={refresh.refreshWhatFits}
        onClose={refresh.dismissOverCredits}
      />
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={refresh.refresh}
            disabled={refresh.isPending}
            aria-label="Refresh on-chain data"
            className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-muted/40 disabled:opacity-60"
          >
            {busy ? (
              <ArrowPathIcon
                className="h-4 w-4 animate-spin text-primary"
                aria-hidden="true"
              />
            ) : (
              <SparklesIcon
                className="h-4 w-4 text-primary"
                aria-hidden="true"
              />
            )}
            {refresh.isPending ? "Refreshing…" : "Refresh data"}
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-[240px] text-xs">
          {enriched.toLocaleString()} wallets enriched
          {awaiting !== null && awaiting > 0
            ? ` · ${awaiting.toLocaleString()} awaiting enrichment`
            : ""}
          {status?.lastEnrichedAt
            ? ` · updated ${timeAgo(status.lastEnrichedAt)}`
            : ""}
          . Refreshes on-chain data (balances, tokens, activity) for your
          wallets so SQL and segments stay current. To add NEW wallets, use
          “Find new wallets” on the Audience page.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default EnrichmentControl;
