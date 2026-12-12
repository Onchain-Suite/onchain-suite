"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { SettingsLoadError } from "./form-parts/settings-load-error";
import { RevenueEventRow } from "./revenue-event-row";
import { RevenueEventsIntro } from "./revenue-events-intro";
import { RevenueEventsSaveBar } from "./revenue-events-save-bar";
import { RosterSkeleton } from "./roster-skeleton";
import { SettingsCard } from "@/settings/components/settings-card";
import { REVENUE_EVENT_CATALOG_LIST_ID } from "@/settings/constants/revenue-events";
import { useRevenueEvents } from "@/settings/hooks/use-revenue-events";
import { MAX_REVENUE_EVENTS } from "@/settings/utils/project-value";

/**
 * Project value: which custom events carry revenue. With the per-contract fee
 * rates on the Contracts card, this is what Estimated LTV measures; with
 * neither, a contact's LTV has no number rather than a made-up one.
 */
export function RevenueEventsCard() {
  const ev = useRevenueEvents();

  return (
    <SettingsCard
      title="Revenue events"
      description="Custom events whose payload reports revenue in USD"
      action={
        <Button
          size="sm"
          variant="outline"
          disabled={!ev.ready || ev.atLimit}
          onClick={ev.addRow}
        >
          <Icon icon={PlusSignIcon} className="mr-1.5 size-4" />
          Add event
        </Button>
      }
    >
      <RevenueEventsIntro />

      {ev.isLoading ? (
        <RosterSkeleton />
      ) : ev.isError ? (
        <SettingsLoadError
          message="Couldn't load your revenue events."
          onRetry={ev.retry}
        />
      ) : ev.rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border/70 bg-background/40 px-6 py-6 text-center text-sm text-muted-foreground">
          No revenue events. Add one for each event you send with a USD amount,
          for example <code className="font-mono">trade_settled</code>.
        </p>
      ) : (
        <ul className="space-y-3">
          {ev.rows.map((row, index) => (
            <RevenueEventRow
              key={row.id}
              row={row}
              errors={ev.rowErrors[index]}
              onChange={ev.updateRow}
              onRemove={ev.removeRow}
            />
          ))}
        </ul>
      )}
      <datalist id={REVENUE_EVENT_CATALOG_LIST_ID}>
        {ev.catalogNames.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <p className="mt-3 text-xs text-muted-foreground">
        Amount field is a top-level key of the event payload holding the USD
        amount. Empty means <code className="font-mono">revenue_usd</code>. Up
        to {MAX_REVENUE_EVENTS} events.
      </p>
      {ev.listIssue ? (
        <p className="mt-1 text-xs text-destructive">{ev.listIssue}</p>
      ) : null}

      {ev.isDirty ? (
        <RevenueEventsSaveBar
          disabled={ev.isSaving || ev.hasIssues}
          pending={ev.isSaving}
          onSave={ev.save}
          onDiscard={ev.discard}
        />
      ) : null}
    </SettingsCard>
  );
}

export default RevenueEventsCard;
