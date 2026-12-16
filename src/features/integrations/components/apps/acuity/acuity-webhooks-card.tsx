"use client";

import { useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";

import { formatRelativeTime } from "@/lib/date";

import { AcuityConnectForm } from "./acuity-connect-form";
import type { AcuityStatus } from "@/integrations/contracts";
import { useAcuityStatus } from "@/integrations/hooks/use-acuity";
import { acuityWebhooksCopy } from "@/integrations/utils/acuity";

export interface AcuityWebhooksCardProps {
  orgId: string | null;
  status: AcuityStatus;
}

/**
 * Whether bookings reach us, in plain words. Repairing a webhook or
 * replacing a revoked key are both a connect with the key again, so both
 * offer the key form right here, with the User ID filled in. "Couldn't check
 * just now" offers a fresh check instead.
 */
export function AcuityWebhooksCard({ orgId, status }: AcuityWebhooksCardProps) {
  const copy = acuityWebhooksCopy(status);
  const [entering, setEntering] = useState(false);
  const { refetch, isFetching } = useAcuityStatus(orgId, true);
  const unknown =
    !status.reconnectRequired && status.webhooksState === "unknown";

  return (
    <Alert variant={copy.tone}>
      <AlertTitle>{copy.title}</AlertTitle>
      <AlertDescription className="flex flex-col gap-2">
        <p>{copy.body}</p>
        {status.verifiedAt && status.webhooksState === "active" ? (
          <p className="text-xs">
            Checked with Acuity {formatRelativeTime(status.verifiedAt)}.
          </p>
        ) : null}
        {copy.needsKey && entering ? (
          <AcuityConnectForm
            orgId={orgId}
            initialUserId={status.account?.userId ?? ""}
            reconnect
            onDone={() => setEntering(false)}
            onCancel={() => setEntering(false)}
          />
        ) : null}
        {copy.needsKey && !entering ? (
          <Button
            size="sm"
            variant="outline"
            className="self-start"
            onClick={() => setEntering(true)}
          >
            Enter API key again
          </Button>
        ) : null}
        {unknown ? (
          <Button
            size="sm"
            variant="outline"
            className="self-start"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            {isFetching ? "Checking…" : "Check again"}
          </Button>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}
