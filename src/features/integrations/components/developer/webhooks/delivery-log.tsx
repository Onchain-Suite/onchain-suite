"use client";

import { RefreshIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";

import { Icon } from "@/components/common";
import { Alert, AlertDescription } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { formatRelativeTime } from "@/lib/date";
import { cn } from "@/lib/utils";

import { HealthBadge } from "../board/health-badge";
import { DeliveryDetail } from "./delivery-detail";
import type { DeliveryOutcome } from "@/integrations/contracts";
import {
  useReplayDelivery,
  useWebhookDeliveries,
} from "@/integrations/hooks/use-webhook-deliveries";
import { formatLatency } from "@/integrations/utils/board-format";

type Filter = "all" | DeliveryOutcome;

export interface DeliveryLogProps {
  endpointId: string;
  /** Send a test ping, offered when the log is empty. */
  onTest: () => void;
  testDisabled: boolean;
}

/**
 * An endpoint's newest delivery attempts on the left, the picked one in full
 * on the right, with a replay. Retries of one event share a delivery id and
 * read as attempt 1, 2, 3.
 */
export function DeliveryLog({
  endpointId,
  onTest,
  testDisabled,
}: DeliveryLogProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const query = useWebhookDeliveries(
    endpointId,
    filter === "all" ? null : filter
  );
  const replay = useReplayDelivery(endpointId);

  const rows = query.data?.deliveries ?? [];
  const picked = rows.find((d) => d.id === pickedId) ?? rows[0] ?? null;

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="failed">Failed</TabsTrigger>
            <TabsTrigger value="succeeded">Succeeded</TabsTrigger>
          </TabsList>
        </Tabs>
        <Button
          size="sm"
          variant="ghost"
          disabled={query.isFetching}
          onClick={() => query.refetch()}
        >
          <Icon icon={RefreshIcon} className="size-3.5" />
          {query.isFetching && !query.isPending ? "Refreshing…" : "Refresh"}
        </Button>
      </div>

      {query.isPending ? (
        <div
          className="grid gap-3 md:grid-cols-[minmax(240px,300px)_minmax(0,1fr)]"
          aria-hidden="true"
        >
          <div className="flex flex-col gap-1.5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 rounded-md" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-md" />
        </div>
      ) : query.isError ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center gap-3">
            Couldn&apos;t load deliveries.
            <Button size="sm" variant="outline" onClick={() => query.refetch()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-md bg-muted/50 p-4">
          <p className="text-sm text-muted-foreground">
            {filter === "all"
              ? `Nothing in the last ${query.data?.retentionDays ?? 14} days. Send a test to see one here.`
              : `No ${filter} deliveries in the last ${query.data?.retentionDays ?? 14} days.`}
          </p>
          {filter === "all" ? (
            <Button
              size="sm"
              variant="outline"
              disabled={testDisabled}
              onClick={onTest}
            >
              Send test
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="grid min-h-0 gap-4 md:grid-cols-[minmax(240px,300px)_minmax(0,1fr)]">
          <ul
            aria-label="Deliveries"
            className="flex max-h-[52vh] flex-col gap-0.5 overflow-y-auto"
          >
            {rows.map((d) => {
              const on = picked?.id === d.id;
              return (
                <li key={d.id}>
                  <button
                    type="button"
                    aria-current={on ? "true" : undefined}
                    onClick={() => setPickedId(d.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none",
                      on ? "bg-muted" : "hover:bg-muted/60"
                    )}
                  >
                    <HealthBadge tone={d.ok ? "success" : "error"}>
                      {d.statusCode ?? "None"}
                    </HealthBadge>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <code className="truncate font-mono text-xs text-foreground">
                        {d.event}
                      </code>
                      <span className="truncate text-xs text-muted-foreground">
                        {formatRelativeTime(d.createdAt)}
                        {d.trigger !== "event" ? ` · ${d.trigger}` : ""}
                        {d.attempt > 1 ? ` · attempt ${d.attempt}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {formatLatency(d.durationMs)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {picked ? (
            <DeliveryDetail
              key={picked.id}
              delivery={picked}
              replaying={replay.isPending}
              onReplay={(id) => replay.mutate(id)}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
