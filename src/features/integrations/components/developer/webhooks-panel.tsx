"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { useMemo, useRef, useState } from "react";

import { Icon } from "@/components/common";
import { Alert, AlertDescription } from "@/components/reui/alert";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { EndpointDialog } from "./endpoint-dialog";
import { RemoveEndpointDialog } from "./remove-endpoint-dialog";
import { EndpointSheet } from "./webhooks/endpoint-sheet";
import { WebhookBoard } from "./webhooks/webhook-board";
import type {
  WebhookEndpoint,
  WebhookEndpointStats,
} from "@/integrations/contracts";
import { WEBHOOK_STATS_WINDOW_HOURS } from "@/integrations/developer.queries";
import { DeveloperApiError } from "@/integrations/developer.service";
import { useWebhookStats } from "@/integrations/hooks/use-webhook-deliveries";
import {
  useWebhookActions,
  useWebhooks,
  useWebhookTopics,
} from "@/integrations/hooks/use-webhooks";
import { statsById } from "@/integrations/utils/board";
import { formatRate } from "@/integrations/utils/board-format";

/** Delivered share across every endpoint in the window, or null (unknown). */
function overallRate(
  rows: Pick<WebhookEndpointStats, "attempts" | "succeeded">[]
) {
  const attempts = rows.reduce((n, r) => n + r.attempts, 0);
  const succeeded = rows.reduce((n, r) => n + r.succeeded, 0);
  return attempts > 0 ? succeeded / attempts : null;
}

function BoardSkeleton() {
  return (
    <Frame spacing="sm" aria-hidden="true">
      <FramePanel className="grid gap-6 md:grid-cols-[minmax(220px,280px)_minmax(96px,1fr)_minmax(300px,380px)]">
        <Skeleton className="h-96 rounded-lg" />
        <span className="hidden md:block" />
        <div className="flex flex-col gap-3">
          <Skeleton className="h-40 rounded-lg" />
          <Skeleton className="h-40 rounded-lg" />
        </div>
      </FramePanel>
    </Frame>
  );
}

/**
 * Outbound webhooks (2.7) as a board: every event topic on the left, every
 * endpoint on the right with its live health, and a line for each
 * subscription. An endpoint opens wide, with its delivery log and settings.
 */
export function WebhooksPanel() {
  const query = useWebhooks();
  const topicsQuery = useWebhookTopics(true);
  const { test, setStatus, remove } = useWebhookActions();
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState<WebhookEndpoint | "new" | null>(null);
  const [removing, setRemoving] = useState<WebhookEndpoint | null>(null);
  // A new endpoint opens once its dialog (and the one-time secret in it) is
  // closed: opening it underneath would take focus from the secret.
  const createdId = useRef<string | null>(null);

  const forbidden =
    query.error instanceof DeveloperApiError && query.error.status === 403;
  const hooks = useMemo(() => query.data ?? [], [query.data]);
  const statsQuery = useWebhookStats(query.isSuccess);
  const stats = statsQuery.data;
  const byId = useMemo(() => statsById(stats?.endpoints), [stats]);
  const windowHours = stats?.windowHours ?? WEBHOOK_STATS_WINDOW_HOURS;
  const open = hooks.find((w) => w.id === openId) ?? null;
  const rate = stats ? overallRate(stats.endpoints) : null;
  const failing = hooks.filter((w) => w.status === "failing").length;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 md:overflow-y-auto">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Webhooks
          </h2>
          <p className="text-sm text-muted-foreground">
            {query.isSuccess && hooks.length > 0
              ? `${hooks.length} ${hooks.length === 1 ? "endpoint" : "endpoints"} · ${formatRate(rate)} delivered in the last ${windowHours}h${failing > 0 ? ` · ${failing} failing` : ""}`
              : "Events POSTed to your server, signed, as they happen."}
          </p>
        </div>
        <Button size="sm" disabled={forbidden} onClick={() => setForm("new")}>
          <Icon icon={PlusSignIcon} className="size-4" />
          Add endpoint
        </Button>
      </header>

      {query.isPending ? (
        <BoardSkeleton />
      ) : query.isError ? (
        <Alert variant={forbidden ? "default" : "destructive"}>
          <AlertDescription className="flex flex-wrap items-center gap-3">
            {forbidden ? (
              "Only workspace owners and admins can manage webhooks."
            ) : (
              <>
                Couldn&apos;t load endpoints.
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => query.refetch()}
                >
                  Retry
                </Button>
              </>
            )}
          </AlertDescription>
        </Alert>
      ) : (
        <WebhookBoard
          hooks={hooks}
          catalog={topicsQuery.data ?? []}
          stats={stats}
          measured={statsQuery.isSuccess}
          windowHours={windowHours}
          canAdd={!forbidden}
          onAdd={() => setForm("new")}
          onOpen={setOpenId}
        />
      )}

      <p className="text-xs leading-relaxed text-muted-foreground">
        Each delivery is signed and carries a delivery id. A failed one is
        retried with growing gaps for about a day, then the endpoint is marked
        failing and deliveries stop until you resume it.
        {statsQuery.isError
          ? " Delivery figures could not be read just now."
          : null}
      </p>

      <EndpointSheet
        hook={open}
        stats={open ? byId.get(open.id) : undefined}
        windowHours={windowHours}
        busy={test.isPending || remove.isPending}
        toggling={setStatus.isPending}
        onToggle={(active) =>
          open &&
          setStatus.mutate({
            id: open.id,
            status: active ? "active" : "paused",
          })
        }
        onResume={() =>
          open && setStatus.mutate({ id: open.id, status: "active" })
        }
        onTest={() => open && test.mutate(open.id)}
        onEdit={() => open && setForm(open)}
        onRemove={() => open && setRemoving(open)}
        onClose={() => setOpenId(null)}
      />
      <EndpointDialog
        target={form}
        onClose={() => {
          setForm(null);
          if (createdId.current) setOpenId(createdId.current);
          createdId.current = null;
        }}
        onCreated={(id) => {
          createdId.current = id;
        }}
      />
      <RemoveEndpointDialog
        webhook={removing}
        pending={remove.isPending}
        onClose={() => setRemoving(null)}
        onConfirm={(w) =>
          remove.mutate(w.id, {
            onSuccess: () => {
              setRemoving(null);
              setOpenId(null);
            },
          })
        }
      />
    </div>
  );
}
