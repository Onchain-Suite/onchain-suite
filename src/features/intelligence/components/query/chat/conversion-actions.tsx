import { memo, useCallback } from "react";

import { Button } from "@/components/ui/button";

import { cn } from "@/lib/utils";

import type { ConversionBindings } from "@/features/intelligence/types/query";

interface ConversionActionsProps {
  /** The stored query behind this answer, when it has one. */
  queryId?: string;
  /** Wallets in the answer, so a segment can be built without a stored query. */
  wallets: string[];
  conversions: ConversionBindings;
}

/**
 * "Use this result": reports and campaigns reference a stored query; a segment
 * can also be built straight from the answer's wallets, so it is offered even
 * when the answer has no queryId (agentic/onchain answers).
 */
export const ConversionActions = memo(function ConversionActions({
  queryId,
  wallets,
  conversions,
}: ConversionActionsProps) {
  const { onConvert, reportPending, segmentPending, campaignPending } =
    conversions;
  const hasQuery = typeof queryId === "string" && queryId.length > 0;
  const targetQueryId = hasQuery ? queryId : null;
  // Point the shared query-scoped mutations at this message's result before
  // the dialog confirms, so actions on older messages target the right run.
  const addToReports = useCallback(
    () => onConvert("report", targetQueryId, wallets),
    [onConvert, targetQueryId, wallets]
  );
  const createSegment = useCallback(
    () => onConvert("segment", targetQueryId, wallets),
    [onConvert, targetQueryId, wallets]
  );
  const launchCampaign = useCallback(
    () => onConvert("campaign", targetQueryId, wallets),
    [onConvert, targetQueryId, wallets]
  );

  if (!hasQuery && wallets.length === 0) return null;

  return (
    <div className="rounded-2xl border border-border/60 bg-background/60 p-4">
      <div className="mb-3">
        <div className="text-sm font-medium text-foreground">
          Use this result
        </div>
        <div className="text-xs text-muted-foreground">
          {hasQuery
            ? "Add these rows to your reports, or turn the wallets into a segment or campaign."
            : "Turn these wallets into an audience segment."}
        </div>
      </div>
      <div
        className={cn(
          "grid gap-2",
          hasQuery ? "sm:grid-cols-3" : "sm:grid-cols-1"
        )}
      >
        {hasQuery ? (
          <Button
            type="button"
            variant="outline"
            onClick={addToReports}
            disabled={reportPending}
            className="justify-start rounded-xl"
          >
            Add to reports
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          onClick={createSegment}
          disabled={segmentPending}
          className="justify-start rounded-xl"
        >
          Create segment
        </Button>
        {hasQuery ? (
          <Button
            type="button"
            onClick={launchCampaign}
            disabled={campaignPending}
            className="justify-start rounded-xl"
          >
            Launch campaign
          </Button>
        ) : null}
      </div>
    </div>
  );
});
