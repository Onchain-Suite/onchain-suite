"use client";

import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";

import type { CalendlyStatus } from "@/integrations/contracts";
import { useCalendlyMutations } from "@/integrations/hooks/use-calendly";
import {
  calendlyErrorText,
  calendlyWebhookCopy,
} from "@/integrations/utils/calendly";

export interface CalendlyWebhookCardProps {
  orgId: string | null;
  status: CalendlyStatus;
}

/**
 * Whether bookings reach us: the booking webhook's state in plain words,
 * with "Try again" when it is not running. While a reconnect is due the
 * retry would fail, so it waits for the reconnect.
 */
export function CalendlyWebhookCard({
  orgId,
  status,
}: CalendlyWebhookCardProps) {
  const { retryWebhook } = useCalendlyMutations(orgId);
  const copy = calendlyWebhookCopy(status.webhook);
  const canRetry = copy.canRetry && !status.reconnectRequired;

  return (
    <Alert variant={copy.tone}>
      <AlertTitle>{copy.title}</AlertTitle>
      <AlertDescription className="flex flex-col gap-2">
        <p>{copy.body}</p>
        {canRetry ? (
          <Button
            size="sm"
            variant="outline"
            className="self-start"
            disabled={retryWebhook.isPending}
            onClick={() =>
              retryWebhook.mutate(undefined, {
                onSuccess: (s) => {
                  const next = calendlyWebhookCopy(s.webhook);
                  if (next.tone === "success") {
                    toast.success("Bookings now arrive here");
                  } else {
                    toast.message(next.title);
                  }
                },
                onError: (e) => toast.error(calendlyErrorText(e)),
              })
            }
          >
            {retryWebhook.isPending ? "Trying again…" : "Try again"}
          </Button>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}
