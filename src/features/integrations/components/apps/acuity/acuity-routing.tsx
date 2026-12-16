"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { formatRelativeTime } from "@/lib/date";

import {
  type ConsentCopy,
  ConsentRoutingRow,
} from "../lead-capture/consent-routing-row";
import type { LeadFormBody } from "@/integrations/contracts";
import {
  useAcuityMutations,
  useAcuityRouting,
} from "@/integrations/hooks/use-acuity";
import { useListOptions } from "@/integrations/hooks/use-list-options";
import {
  acuityErrorText,
  appointmentTypeTitle,
} from "@/integrations/utils/acuity";
import { isNotDeployed } from "@/integrations/utils/connection-errors";
import { activityLine } from "@/integrations/utils/lead-routing";

const BOOKINGS = ["booking", "bookings"] as const;
/** Rows drawn at a time. */
const TYPE_STEP = 50;
/** The default rule's row id; appointment type ids are digits, so never
 *  this. */
const DEFAULT_ID = "__default";

const DEFAULT_COPY: ConsentCopy = {
  label: "Count every booking as opted in",
  on: "Every booking records consent, unless the intake form has an opt-in box they left unticked. Keep this on only if booking itself is a sign-up.",
  off: "A booking is opted in only when they tick an opt-in box on your intake form. Everyone else is held as pending until they confirm.",
};

const TYPE_COPY: ConsentCopy = {
  label: "Count every booking of this type as opted in",
  on: "Every booking of this type records consent, unless they leave an opt-in box unticked.",
  off: "Opted in only when they tick an opt-in box on the intake form.",
};

export interface AcuityRoutingProps {
  orgId: string | null;
}

/** Where bookings go: a default for every booking, then per appointment
 *  type a list and tags added on top, each with its consent switch. */
export function AcuityRouting({ orgId }: AcuityRoutingProps) {
  const query = useAcuityRouting(orgId, true);
  const { saveDefault, saveAppointmentType } = useAcuityMutations(orgId);
  const lists = useListOptions(orgId);
  const [shown, setShown] = useState(TYPE_STEP);
  const { mutate: putDefault } = saveDefault;
  const { mutate: putType } = saveAppointmentType;
  const onSave = useCallback(
    (id: string, body: LeadFormBody) => {
      const onError = (e: Error) => toast.error(acuityErrorText(e));
      if (id === DEFAULT_ID) putDefault(body, { onError });
      else putType({ appointmentTypeId: id, body }, { onError });
    },
    [putDefault, putType]
  );

  if (query.isLoading) return <Skeleton className="h-32 w-full rounded-xl" />;
  if (query.error) {
    return isNotDeployed(query.error) ? null : (
      <p className="text-xs text-destructive" role="alert">
        {acuityErrorText(query.error)}
      </p>
    );
  }
  const routing = query.data;
  if (!routing) return null;
  const types = routing.appointmentTypes;
  const fallback = routing.default.consentMode;

  return (
    <section aria-label="Where bookings go" className="flex flex-col gap-2">
      <div>
        <h3 className="text-sm font-medium text-foreground">
          Where bookings go
        </h3>
        <p className="text-xs text-muted-foreground">
          Every booking gets the default list and tags. An appointment
          type&apos;s list and tags are added to the default, not used instead
          of it.
        </p>
      </div>
      <ul className="overflow-hidden rounded-xl border border-line-subtle bg-card">
        <ConsentRoutingRow
          id={DEFAULT_ID}
          title="Every booking"
          detail="Default"
          rule={routing.default}
          lists={lists}
          onSave={onSave}
          copy={DEFAULT_COPY}
        />
        {types.slice(0, shown).map((t) => (
          <ConsentRoutingRow
            key={t.appointmentTypeId}
            id={t.appointmentTypeId}
            title={appointmentTypeTitle(t)}
            detail={activityLine(
              t.bookings,
              BOOKINGS,
              t.lastBookingAt,
              formatRelativeTime
            )}
            rule={t}
            fallback={fallback}
            lists={lists}
            onSave={onSave}
            copy={TYPE_COPY}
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
          Show more appointment types ({types.length - shown} left)
        </Button>
      ) : null}
      {types.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Each appointment type shows here after its first booking, so you can
          add to the default per type.
        </p>
      ) : null}
    </section>
  );
}
