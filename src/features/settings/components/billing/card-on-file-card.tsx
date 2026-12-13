"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { SettingsCard } from "../settings-card";
import { CardOnFileSaving } from "./card-on-file-saving";
import { CardOnFileSummary } from "./card-on-file-summary";
import { useCardOnFile } from "@/settings/hooks/use-card-on-file";

/**
 * Card on file for the org, with an Add / Update action that starts the hosted
 * Stripe card-save flow and redirects to it (no card fields on our page). Saving
 * a card is what lets renewals auto-charge on the expiry day - without one the
 * org still gets reminder emails and the hosted Pay link, just not silent
 * charging.
 *
 * A workspace on a card subscription has a card of another kind: the one Stripe
 * renews the subscription on. It is shown as that, and its action opens
 * Stripe's billing portal, the only place it can be changed.
 */
export function CardOnFileCard() {
  const card = useCardOnFile();

  return (
    <SettingsCard
      replayBlock
      title="Card on file"
      description={card.view.description}
    >
      {card.isLoading ? (
        <Skeleton className="h-14 w-full rounded-xl" />
      ) : card.isError ? (
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Couldn&apos;t load your card on file.
          </p>
          <Button variant="outline" size="sm" onClick={() => card.refetch()}>
            Retry
          </Button>
        </div>
      ) : card.isSaving ? (
        <CardOnFileSaving />
      ) : (
        <CardOnFileSummary
          view={card.view}
          isPending={card.actionPending}
          onAction={card.runAction}
        />
      )}
    </SettingsCard>
  );
}

export default CardOnFileCard;
