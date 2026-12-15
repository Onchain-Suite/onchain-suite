"use client";

import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";

import { formatRelativeTime } from "@/lib/date";

import type {
  CommerceProvider,
  CommerceStatus,
  CommerceSyncState,
} from "@/integrations/contracts";
import { useCommerceMutations } from "@/integrations/hooks/use-commerce";
import {
  COMMERCE_LABEL,
  commerceErrorText,
  pausedNote,
  SYNC_STATE_LABEL,
} from "@/integrations/utils/commerce";
import {
  ConnectionsError,
  isNotDeployed,
} from "@/integrations/utils/connection-errors";

const STATE_VARIANT: Record<
  CommerceSyncState,
  | "success-light"
  | "info-light"
  | "warning-light"
  | "destructive-light"
  | "secondary"
> = {
  idle: "secondary",
  backfilling: "info-light",
  live: "success-light",
  error: "destructive-light",
  paused: "warning-light",
};

const count = new Intl.NumberFormat("en-US");

export interface CommerceSyncCardProps {
  provider: CommerceProvider;
  status: CommerceStatus;
  canManage: boolean;
  canPause: boolean;
  onPauseMissing: () => void;
}

/** Which store, how the sync is doing, and Sync now / Pause / Resume. */
export function CommerceSyncCard({
  provider,
  status,
  canManage,
  canPause,
  onPauseMissing,
}: CommerceSyncCardProps) {
  const { sync, pause, resume } = useCommerceMutations(provider);
  const { store } = status;
  const s = status.sync;
  const paused = status.paused === true;
  const label = COMMERCE_LABEL[provider];

  const onSync = () =>
    sync.mutate(undefined, {
      onSuccess: () => toast.success("Sync started"),
      onError: (e) => {
        const busy =
          e instanceof ConnectionsError && e.code === "COMMERCE_SYNC_RUNNING";
        (busy ? toast.info : toast.error)(commerceErrorText(e));
      },
    });
  const onPauseError = (e: Error) => {
    if (isNotDeployed(e)) {
      onPauseMissing();
      toast.info("Pausing isn't available on this server yet.");
    } else toast.error(commerceErrorText(e));
  };

  return (
    <section
      aria-label={`${label} sync`}
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {store?.name ?? store?.domain ?? label}
          </p>
          {store?.name ? (
            <p className="truncate text-xs text-muted-foreground">
              {store.domain}
            </p>
          ) : null}
        </div>
        <Badge variant={STATE_VARIANT[s.state]}>
          {SYNC_STATE_LABEL[s.state]}
        </Badge>
      </div>

      <dl className="grid grid-cols-3 gap-2 text-xs">
        <div>
          <dt className="text-muted-foreground">Customers</dt>
          <dd className="text-sm font-medium text-foreground tabular-nums">
            {count.format(s.customers)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Orders</dt>
          <dd className="text-sm font-medium text-foreground tabular-nums">
            {count.format(s.orders)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Last event</dt>
          <dd className="text-sm font-medium text-foreground">
            {s.lastEventAt ? formatRelativeTime(s.lastEventAt) : "None yet"}
          </dd>
        </div>
      </dl>

      {s.error ? (
        <Alert variant="destructive">
          <AlertDescription>{s.error}</AlertDescription>
        </Alert>
      ) : null}
      {status.webhooks !== "active" && !paused ? (
        <p className="text-xs text-warning">
          Live updates aren&apos;t set up on the store, so new customers and
          orders arrive only when you sync.
        </p>
      ) : null}
      {paused ? (
        <div className="flex flex-col gap-1 text-xs text-muted-foreground">
          <p className="font-medium text-foreground">
            Paused
            {status.pausedAt ? ` ${formatRelativeTime(status.pausedAt)}` : ""}
          </p>
          {pausedNote(provider).map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      ) : null}

      {canManage ? (
        <div className="flex flex-wrap gap-2">
          {paused ? (
            <Button
              size="sm"
              disabled={resume.isPending}
              onClick={() =>
                resume.mutate(undefined, {
                  onSuccess: () =>
                    toast.success("Sync resumed, catching up quietly"),
                  onError: onPauseError,
                })
              }
            >
              Resume sync
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              disabled={sync.isPending || s.state === "backfilling"}
              onClick={onSync}
            >
              {s.state === "backfilling" ? "Syncing…" : "Sync now"}
            </Button>
          )}
          {canPause && !paused ? (
            <Button
              size="sm"
              variant="ghost"
              disabled={pause.isPending}
              onClick={() =>
                pause.mutate(undefined, {
                  onSuccess: () => toast.success("Sync paused"),
                  onError: onPauseError,
                })
              }
            >
              Pause sync
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
