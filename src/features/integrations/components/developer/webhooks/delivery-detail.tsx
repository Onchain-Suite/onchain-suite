"use client";

import { RepeatIcon } from "@hugeicons/core-free-icons";
import { useMemo } from "react";

import { Icon } from "@/components/common";
import { CopyButton } from "@/components/common/copy-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";

import { formatDate } from "@/lib/date";

import { HealthBadge } from "../board/health-badge";
import type { WebhookDelivery } from "@/integrations/contracts";
import { formatLatency, prettyJson } from "@/integrations/utils/board-format";

const TRIGGER_LABEL: Record<WebhookDelivery["trigger"], string> = {
  event: "Event",
  test: "Test",
  replay: "Replay",
};

interface BodyProps {
  label: string;
  text: string | null;
  empty: string;
}

function Body({ label, text, empty }: BodyProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
        {text ? (
          <CopyButton value={text} label={`Copy ${label.toLowerCase()}`} />
        ) : null}
      </div>
      {text ? (
        <pre className="max-h-64 overflow-auto rounded-md bg-muted px-3 py-2.5 font-mono text-xs leading-relaxed text-foreground">
          {text}
        </pre>
      ) : (
        <p className="rounded-md bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground">
          {empty}
        </p>
      )}
    </div>
  );
}

export interface DeliveryDetailProps {
  delivery: WebhookDelivery;
  replaying: boolean;
  onReplay: (attemptId: string) => void;
}

/** One attempt in full: what was sent, how the endpoint answered, and a replay. */
export function DeliveryDetail({
  delivery,
  replaying,
  onReplay,
}: DeliveryDetailProps) {
  const request = useMemo(
    () => prettyJson(delivery.request),
    [delivery.request]
  );
  const response = useMemo(
    () => prettyJson(delivery.response),
    [delivery.response]
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <HealthBadge tone={delivery.ok ? "success" : "error"} dot>
              {delivery.statusCode ?? "No answer"}
            </HealthBadge>
            <code className="font-mono text-sm font-medium text-foreground">
              {delivery.event}
            </code>
            {delivery.trigger !== "event" ? (
              <HealthBadge tone="info">
                {TRIGGER_LABEL[delivery.trigger]}
              </HealthBadge>
            ) : null}
          </span>
          <span className="text-xs text-muted-foreground">
            {formatDate(delivery.createdAt)} · attempt {delivery.attempt} ·{" "}
            {formatLatency(delivery.durationMs)}
          </span>
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={replaying || delivery.request === null}
          title={
            delivery.request === null
              ? "What this delivery sent was not kept, so it cannot be replayed."
              : undefined
          }
          onClick={() => onReplay(delivery.id)}
        >
          <Icon icon={RepeatIcon} className="size-3.5" />
          {replaying ? "Replaying…" : "Replay"}
        </Button>
      </header>

      {delivery.error ? (
        <Alert variant="destructive">
          <AlertTitle>Not delivered</AlertTitle>
          <AlertDescription>{delivery.error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>Delivery id</span>
        <code className="min-w-0 truncate font-mono text-foreground">
          {delivery.deliveryId}
        </code>
        <CopyButton value={delivery.deliveryId} label="Copy delivery id" />
      </div>

      <Body
        label="Request"
        text={request}
        empty="The body of this delivery was not kept."
      />
      <Body
        label="Response"
        text={response}
        empty="The endpoint sent no body."
      />
    </div>
  );
}
