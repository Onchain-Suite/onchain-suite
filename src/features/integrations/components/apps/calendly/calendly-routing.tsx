"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { formatRelativeTime } from "@/lib/date";

import { LeadRoutingRow } from "../lead-capture/lead-routing-row";
import type {
  CalendlyEventTypeRouting,
  LeadRoutingBody,
} from "@/integrations/contracts";
import {
  useCalendlyMutations,
  useCalendlyRouting,
} from "@/integrations/hooks/use-calendly";
import { useListOptions } from "@/integrations/hooks/use-list-options";
import {
  calendlyErrorText,
  eventTypeTitle,
} from "@/integrations/utils/calendly";
import { isNotDeployed } from "@/integrations/utils/connection-errors";
import { activityLine } from "@/integrations/utils/lead-routing";

const BOOKINGS = ["booking", "bookings"] as const;
/** Rows drawn at a time. */
const TYPE_STEP = 50;
/** The default rule's row id; event type ids are uuids, so never this. */
const DEFAULT_ID = "__default";

function typeDetail(t: CalendlyEventTypeRouting): string {
  return [
    t.active === false ? "Inactive" : null,
    activityLine(t.bookings, BOOKINGS, t.lastBookingAt, formatRelativeTime),
  ]
    .filter(Boolean)
    .join(", ");
}

export interface CalendlyRoutingProps {
  orgId: string | null;
}

/** Where bookings go: a default for every booking, then per event type a
 *  list and tags added on top of it. */
export function CalendlyRouting({ orgId }: CalendlyRoutingProps) {
  const query = useCalendlyRouting(orgId, true);
  const { saveDefault, saveEventType } = useCalendlyMutations(orgId);
  const lists = useListOptions(orgId);
  const [shown, setShown] = useState(TYPE_STEP);
  const { mutate: putDefault } = saveDefault;
  const { mutate: putType } = saveEventType;
  const onSave = useCallback(
    (id: string, body: LeadRoutingBody) => {
      const onError = (e: Error) => toast.error(calendlyErrorText(e));
      if (id === DEFAULT_ID) putDefault(body, { onError });
      else putType({ eventTypeId: id, body }, { onError });
    },
    [putDefault, putType]
  );

  if (query.isLoading) return <Skeleton className="h-32 w-full rounded-xl" />;
  if (query.error) {
    return isNotDeployed(query.error) ? null : (
      <p className="text-xs text-destructive" role="alert">
        {calendlyErrorText(query.error)}
      </p>
    );
  }
  const routing = query.data;
  if (!routing) return null;
  const types = routing.eventTypes;

  return (
    <section aria-label="Where bookings go" className="flex flex-col gap-2">
      <div>
        <h3 className="text-sm font-medium text-foreground">
          Where bookings go
        </h3>
        <p className="text-xs text-muted-foreground">
          Every booking gets the default list and tags. An event type&apos;s
          list and tags are added to the default, not used instead of it.
        </p>
      </div>
      <ul className="overflow-hidden rounded-xl border border-line-subtle bg-card">
        <LeadRoutingRow
          id={DEFAULT_ID}
          title="Every booking"
          detail="Default"
          rule={routing.default}
          lists={lists}
          onSave={onSave}
        />
        {types.slice(0, shown).map((t) => (
          <LeadRoutingRow
            key={t.eventTypeId}
            id={t.eventTypeId}
            title={eventTypeTitle(t)}
            detail={typeDetail(t)}
            rule={t}
            lists={lists}
            onSave={onSave}
          />
        ))}
      </ul>
      {types.length > shown ? (
        <Button
          size="sm"
          variant="ghost"
          className="self-start"
          onClick={() => setShown((n) => n + TYPE_STEP)}
        >
          Show more event types ({types.length - shown} left)
        </Button>
      ) : null}
      {types.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Your event types show here so you can add to the default per type.
        </p>
      ) : null}
      {!routing.eventTypesLive ? (
        <p className="text-xs text-muted-foreground">
          Calendly didn&apos;t list your event types just now, so only types
          that have had bookings show.
        </p>
      ) : null}
    </section>
  );
}
