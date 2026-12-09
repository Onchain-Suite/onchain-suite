"use client";

import { RefreshIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";

import { Icon } from "@/components/common";
import { CopyButton } from "@/components/common/copy-button";
import { Button } from "@/components/ui/button";

import { formatDate, formatRelativeTime } from "@/lib/date";

import { RollSecretDialog } from "./roll-secret-dialog";
import type {
  WebhookEndpoint,
  WebhookEndpointStats,
} from "@/integrations/contracts";
import { SIGNATURE_HEADER } from "@/integrations/data/api-reference";
import { TOPIC_DESCRIPTIONS } from "@/integrations/data/webhook-topics";
import { formatLatency, formatRate } from "@/integrations/utils/board-format";

/** What one delivery looks like on the wire, for whoever writes the receiver. */
const DELIVERY_EXAMPLE = `POST <your endpoint>
Content-Type: application/json
X-OnChain-Event: contact.created
X-OnChain-Delivery: <delivery id>
X-OnChain-Signature: t=<unix>,v1=<signature>

{ "id": "<delivery id>", "type": "contact.created", "createdAt": "<ISO time>", "data": { … } }`;

const LABEL = "text-xs font-medium text-muted-foreground";

interface FactProps {
  label: string;
  children: React.ReactNode;
}

function Fact({ label, children }: FactProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className={LABEL}>{label}</dt>
      <dd className="min-w-0 text-sm text-foreground tabular-nums">
        {children}
      </dd>
    </div>
  );
}

export interface EndpointOverviewProps {
  hook: WebhookEndpoint;
  stats: WebhookEndpointStats | undefined;
  windowHours: number;
}

/**
 * An endpoint's settings: its figures, what it hears, its signing secret (with
 * a roll), and how to verify a delivery.
 */
export function EndpointOverview({
  hook,
  stats,
  windowHours,
}: EndpointOverviewProps) {
  const [rolling, setRolling] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <dl className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <Fact label={`Delivered, ${windowHours}h`}>
          {formatRate(stats?.successRate ?? null)}
        </Fact>
        <Fact label="Avg latency">
          {formatLatency(stats?.avgDurationMs ?? null)}
        </Fact>
        <Fact label="Last delivery">
          {hook.lastDeliveryAt
            ? `${hook.lastDeliveryStatus ?? "No answer"}, ${formatRelativeTime(hook.lastDeliveryAt)}`
            : "Nothing yet"}
        </Fact>
        <Fact label="Failed in a row">{hook.failureCount}</Fact>
        <Fact label="Added">
          {hook.createdAt ? formatDate(hook.createdAt) : "Unknown"}
        </Fact>
        <Fact label="Events">{hook.events.length}</Fact>
      </dl>

      <section className="flex flex-col gap-2">
        <h4 className={LABEL}>Signing secret</h4>
        <div className="flex flex-wrap items-center gap-3">
          <code className="rounded-md bg-muted px-2.5 py-1.5 font-mono text-xs text-foreground">
            {hook.secretHint ?? "whsec_••••"}
          </code>
          <Button size="sm" variant="outline" onClick={() => setRolling(true)}>
            <Icon icon={RefreshIcon} className="size-3.5" />
            Roll secret
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Shown in full only when it is made. Roll it if it leaked or you lost
          it.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h4 className={LABEL}>Subscribed to</h4>
        {hook.events.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing. Edit the endpoint to choose its events.
          </p>
        ) : (
          <ul className="grid gap-x-6 gap-y-1.5 md:grid-cols-2">
            {hook.events.map((id) => (
              <li key={id} className="flex min-w-0 flex-col">
                <code className="font-mono text-xs text-foreground">{id}</code>
                {TOPIC_DESCRIPTIONS[id] ? (
                  <span className="text-xs text-muted-foreground">
                    {TOPIC_DESCRIPTIONS[id]}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h4 className={LABEL}>Verify every delivery</h4>
          <CopyButton value={SIGNATURE_HEADER} label="Copy signature format" />
        </div>
        <pre className="overflow-x-auto rounded-md bg-muted px-3 py-2.5 font-mono text-xs leading-relaxed text-foreground">
          {DELIVERY_EXAMPLE}
        </pre>
        <ul className="flex list-disc flex-col gap-1 pl-4 text-xs leading-relaxed text-muted-foreground">
          <li>
            The signature is the HMAC-SHA256 of{" "}
            <code className="font-mono">{"<t>.<rawBody>"}</code> with the
            signing secret. Sign the raw request body: re-serialising the JSON
            reorders keys and the signature never matches.
          </li>
          <li>Compare signatures with a constant-time equality check.</li>
          <li>
            The delivery id is the same on every retry and replay. Store it and
            skip any you have seen, so a delivery that arrives twice is handled
            once.
          </li>
        </ul>
      </section>

      <RollSecretDialog hook={hook} open={rolling} onOpenChange={setRolling} />
    </div>
  );
}
