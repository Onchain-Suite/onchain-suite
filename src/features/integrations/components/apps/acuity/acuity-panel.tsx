"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Skeleton } from "@/components/ui/skeleton";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import { useMyOrgRole } from "@/hooks/client/use-my-org-role";
import { formatRelativeTime } from "@/lib/date";

import { ConnectedHeader } from "../lead-capture/connected-header";
import { LeadCaptureDisconnect } from "../lead-capture/lead-capture-disconnect";
import { NotAvailable } from "../not-available";
import { AcuityConnectForm } from "./acuity-connect-form";
import { AcuityRouting } from "./acuity-routing";
import { AcuityWebhooksCard } from "./acuity-webhooks-card";
import {
  useAcuityMutations,
  useAcuityStatus,
} from "@/integrations/hooks/use-acuity";
import {
  acuityAccountLine,
  acuityDeliveryErrorCopy,
  acuityErrorText,
  acuityLeftoverText,
} from "@/integrations/utils/acuity";
import { isNotDeployed } from "@/integrations/utils/connection-errors";
import { activityLine } from "@/integrations/utils/lead-routing";

const NAME = "Acuity Scheduling";
const DELIVERIES = [
  "booking or reschedule",
  "bookings and reschedules",
] as const;

const DISCONNECT = [
  "New bookings stop arriving: we remove our webhooks from Acuity, then delete the saved API key. Contacts already here stay, with their lists and tags.",
  "Where bookings go is kept in case you connect again.",
];

/**
 * Acuity Scheduling, end to end: connect with a User ID and API key, see
 * whether bookings are flowing (and repair it when not), choose where
 * bookings go, disconnect. The status read is the source of truth for
 * "connected". Settings are OWNER/ADMIN only.
 */
export function AcuityPanel() {
  const { organizationId } = useAccountOrg();
  const { role, loading: roleLoading } = useMyOrgRole();
  const canManage = role === "OWNER" || role === "ADMIN";
  const status = useAcuityStatus(organizationId, canManage);
  const { disconnect } = useAcuityMutations(organizationId);
  // What a disconnect could not remove at Acuity, shown after the panel
  // has gone back to the connect form.
  const [leftover, setLeftover] = useState<string | null>(null);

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
        <AlertDescription>{acuityErrorText(status.error)}</AlertDescription>
      </Alert>
    );
  }

  const { data } = status;
  if (!data?.connected) {
    return (
      <div className="flex flex-col gap-4">
        {leftover ? (
          <Alert variant="warning">
            <AlertTitle>Some webhooks are still in Acuity</AlertTitle>
            <AlertDescription>{leftover}</AlertDescription>
          </Alert>
        ) : null}
        <AcuityConnectForm orgId={organizationId} />
      </div>
    );
  }

  const accountLine = acuityAccountLine(data.account);
  // A required reconnect is already the webhooks card's headline.
  const problem =
    data.lastError &&
    !(data.reconnectRequired && data.lastError === "ACUITY_RECONNECT_REQUIRED")
      ? acuityDeliveryErrorCopy(data.lastError)
      : null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-0.5">
        <ConnectedHeader
          name={NAME}
          account={data.account?.name ?? null}
          activity={activityLine(
            data.deliveries,
            DELIVERIES,
            data.lastDeliveryAt,
            formatRelativeTime
          )}
          needsReconnect={data.reconnectRequired}
        />
        {accountLine ? (
          <p className="text-xs text-muted-foreground">{accountLine}</p>
        ) : null}
      </div>
      <AcuityWebhooksCard orgId={organizationId} status={data} />
      {problem ? (
        <Alert variant={problem.tone}>
          <AlertTitle>
            {problem.tone === "info"
              ? "Last delivery note"
              : "Last delivery problem"}
            {data.lastErrorAt
              ? `, ${formatRelativeTime(data.lastErrorAt)}`
              : ""}
          </AlertTitle>
          <AlertDescription>{problem.text}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-col gap-1 text-sm text-muted-foreground">
        <p>
          Every booking arrives as a contact, with their answers to your intake
          form. A booking isn&apos;t a marketing opt-in: the contact is held as
          pending until they confirm, unless they tick an opt-in box on your
          intake form.
        </p>
        <p>
          A wallet is read only from an intake question about their wallet.
          Email is optional: a booking with only a wallet still becomes a
          contact.
        </p>
      </div>
      <AcuityRouting orgId={organizationId} />
      <LeadCaptureDisconnect
        name="Acuity"
        consequences={DISCONNECT}
        pending={disconnect.isPending}
        onConfirm={() =>
          disconnect.mutate(undefined, {
            onSuccess: (result) => {
              const text = acuityLeftoverText(result);
              setLeftover(text);
              if (text)
                toast.warning(
                  "Acuity disconnected. Some webhooks still need removing in Acuity."
                );
              else toast.success("Acuity disconnected");
            },
            onError: (e) => toast.error(acuityErrorText(e)),
          })
        }
      />
    </div>
  );
}
