"use client";

import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Skeleton } from "@/components/ui/skeleton";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import { useMyOrgRole } from "@/hooks/client/use-my-org-role";
import { formatRelativeTime } from "@/lib/date";

import { ConnectedHeader } from "../lead-capture/connected-header";
import { LeadCaptureConnect } from "../lead-capture/lead-capture-connect";
import { LeadCaptureDisconnect } from "../lead-capture/lead-capture-disconnect";
import { NotAvailable } from "../not-available";
import { CalendlyRouting } from "./calendly-routing";
import { CalendlyWebhookCard } from "./calendly-webhook-card";
import {
  useCalendlyMutations,
  useCalendlyStatus,
} from "@/integrations/hooks/use-calendly";
import { calendlyErrorText } from "@/integrations/utils/calendly";
import { isNotDeployed } from "@/integrations/utils/connection-errors";
import { activityLine } from "@/integrations/utils/lead-routing";

const NAME = "Calendly";
const BOOKINGS = ["booking", "bookings"] as const;

const DISCONNECT = [
  "New bookings stop arriving: we remove our webhook from Calendly. Contacts already here stay, with their lists and tags.",
  "Where bookings go is kept in case you connect again. To remove our app from your Calendly account too, do it in your Calendly settings.",
];

/**
 * Calendly, end to end: connect, see whether bookings are flowing (and fix
 * it when not), choose where bookings go, disconnect. The status read is the
 * source of truth for "connected". Settings are OWNER/ADMIN only.
 */
export function CalendlyPanel() {
  const { organizationId } = useAccountOrg();
  const { role, loading: roleLoading } = useMyOrgRole();
  const canManage = role === "OWNER" || role === "ADMIN";
  const status = useCalendlyStatus(organizationId, canManage);
  const { disconnect } = useCalendlyMutations(organizationId);

  if (roleLoading || (canManage && status.isLoading)) {
    return <Skeleton className="h-32 w-full rounded-xl" />;
  }
  if (!canManage) {
    return (
      <Alert>
        <AlertDescription>
          Ask a workspace owner or admin to connect {NAME}.
        </AlertDescription>
      </Alert>
    );
  }
  if (status.error) {
    return isNotDeployed(status.error) ? (
      <NotAvailable name={NAME} />
    ) : (
      <Alert variant="destructive">
        <AlertDescription>{calendlyErrorText(status.error)}</AlertDescription>
      </Alert>
    );
  }

  const { data } = status;
  if (!data?.connected) {
    return (
      <LeadCaptureConnect
        connector="calendly"
        name={NAME}
        signInWith="Calendly"
        orgId={organizationId}
        configured={data?.configured ?? true}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <ConnectedHeader
        name={NAME}
        account={data.account?.name ?? null}
        activity={activityLine(
          data.bookings,
          BOOKINGS,
          data.lastBookingAt,
          formatRelativeTime
        )}
        needsReconnect={data.reconnectRequired}
      />
      {data.reconnectRequired ? (
        <Alert variant="warning">
          <AlertTitle>Reconnect Calendly</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <p>
              Your Calendly sign-in has expired. Reconnect to keep bookings
              flowing and to change where they go.
            </p>
            <LeadCaptureConnect
              connector="calendly"
              name={NAME}
              signInWith="Calendly"
              orgId={organizationId}
              configured={data.configured}
              reconnect
            />
          </AlertDescription>
        </Alert>
      ) : null}
      <CalendlyWebhookCard orgId={organizationId} status={data} />
      <div className="flex flex-col gap-1 text-sm text-muted-foreground">
        <p>
          Bookings arrive as contacts, with their answers to your booking
          questions. They&apos;re not opted in to marketing until they confirm.
        </p>
        <p>
          A canceled booking is recorded on the contact&apos;s activity. It
          never removes the contact.
        </p>
      </div>
      <CalendlyRouting orgId={organizationId} />
      <LeadCaptureDisconnect
        name={NAME}
        consequences={DISCONNECT}
        pending={disconnect.isPending}
        onConfirm={() =>
          disconnect.mutate(undefined, {
            onSuccess: () => toast.success(`${NAME} disconnected`),
            onError: (e) => toast.error(calendlyErrorText(e)),
          })
        }
      />
    </div>
  );
}
