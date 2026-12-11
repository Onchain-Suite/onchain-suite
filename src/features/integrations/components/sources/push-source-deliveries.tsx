"use client";

import { cn } from "@/lib/utils";

import { usePushSourceStatus } from "@/integrations/hooks/use-push-source-status";
import {
  pushDeliveryLine,
  pushStatusFor,
  pushStatusKeyFor,
  type PushStatusLine,
  pushTestLine,
} from "@/integrations/utils/push-source-status";

const TONE: Record<PushStatusLine["tone"], string> = {
  waiting: "text-muted-foreground",
  ok: "text-muted-foreground",
  skipped: "text-warning",
};

export interface PushSourceDeliveriesProps {
  /** The catalog source the dialog is open on. */
  sourceId: string;
}

/**
 * What the source last sent: the last live request, and separately the last
 * test-key one. Polls while nothing live has arrived. Shows nothing while
 * loading, or when the server has no status route yet or the read failed.
 */
export function PushSourceDeliveries({ sourceId }: PushSourceDeliveriesProps) {
  const { statuses } = usePushSourceStatus({ pollFor: sourceId });
  if (!pushStatusKeyFor(sourceId) || !statuses) return null;
  const status = pushStatusFor(statuses, sourceId);
  const live = pushDeliveryLine(status, sourceId);
  const test = pushTestLine(status, sourceId);
  return (
    <div className="space-y-1" aria-live="polite">
      <p className={cn("text-xs", TONE[live.tone])}>{live.text}</p>
      {test ? (
        <p className={cn("text-xs", TONE[test.tone])}>{test.text}</p>
      ) : null}
    </div>
  );
}
