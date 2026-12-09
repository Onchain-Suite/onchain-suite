"use client";

import {
  Alert02Icon,
  ArrowReloadHorizontalIcon,
} from "@hugeicons/core-free-icons";
import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useEffect, useRef } from "react";

import { Icon } from "@/components/common";
import { Alert, AlertDescription } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { RunProgress } from "../connect/run-progress";
import { RunStatusError } from "../connect/run-status-error";
import { audienceKeys } from "@/audience";
import { useConnectorRun } from "@/integrations/hooks/use-connector-run";
import type { ConnectorDef } from "@/integrations/types/connectors";
import {
  isRunLive,
  runPanelStatus,
  runStartLabel,
  syncTotals,
} from "@/integrations/utils/runs";

const VERBS = { start: "Sync now", again: "Sync again" };

export interface SourceRunProps {
  def: ConnectorDef;
  /** What this sync does, in a sentence. */
  intro: string;
  fallback: ReactNode;
}

/**
 * A source sync that runs on the server: users from Privy, rows from a Dune
 * query, wallets from a subgraph. Starting it answers at once and the numbers
 * are the server's own, read every few seconds while it runs. Closing this
 * does not stop it; Stop does, and Continue picks up from there.
 *
 * `fallback` renders when this server has no background runs yet.
 */
export function SourceRun({ def, intro, fallback }: SourceRunProps) {
  const qc = useQueryClient();
  const r = useConnectorRun(def.id);

  const wasLive = useRef(false);
  useEffect(() => {
    const live = isRunLive(r.run);
    if (wasLive.current && !live) {
      qc.invalidateQueries({ queryKey: audienceKeys.all });
    }
    wasLive.current = live;
  }, [r.run, qc]);

  if (r.unavailable) return <>{fallback}</>;
  if (r.statusError) {
    return (
      <RunStatusError message={r.statusError} onRetry={() => r.retryStatus()} />
    );
  }

  const live = isRunLive(r.run);
  const t = syncTotals(r.run?.totals ?? {});
  const shown = r.run && r.run.state !== "idle";
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-sm font-medium text-foreground">Sync</span>
          <p className="text-xs text-muted-foreground">{intro}</p>
        </div>
        {r.isLoading ? (
          <Skeleton className="h-8 w-28" />
        ) : !live ? (
          <Button size="sm" onClick={() => r.start({})} disabled={r.isStarting}>
            <Icon icon={ArrowReloadHorizontalIcon} className="mr-1.5 size-4" />
            {runStartLabel(r.run, VERBS)}
          </Button>
        ) : null}
      </div>
      {r.actionError ? (
        <Alert variant="destructive">
          <Icon icon={Alert02Icon} />
          <AlertDescription>{r.actionError}</AlertDescription>
        </Alert>
      ) : null}
      {shown && r.run ? (
        <RunProgress
          status={runPanelStatus(r.run)}
          running={
            r.isStopping
              ? "Stopping after this batch…"
              : `Reading from ${def.label}. You can close this; it carries on.`
          }
          done="Up to date."
          error={r.run.error}
          inPanel
          onStop={r.isStopping ? undefined : () => r.stop()}
          stats={[
            { label: "Read", value: t.read },
            { label: "New contacts", value: t.created },
            { label: "Already here", value: t.alreadySynced },
            { label: "Skipped", value: t.skipped },
          ]}
          notes={[
            ...(r.run.incomplete
              ? [
                  `${def.label} had more than it would hand over in one go. Sync again to pick up the rest.`,
                ]
              : []),
            ...t.warnings,
          ]}
        />
      ) : null}
    </div>
  );
}
