"use client";

import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { useQuery } from "@tanstack/react-query";

import { Icon } from "@/components/common";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Progress } from "@/components/ui/progress";

import { ContractIndexActions } from "./contract-index-actions";
import { ContractIndexPhaseBadge } from "./contract-index-phase-badge";
import { ContractIndexRetryNotice } from "./contract-index-retry-notice";
import { contractIndexQueries } from "@/audience/contract-index.queries";
import type { ContractIndexView } from "@/audience/contracts";
import { useContractIndexAction } from "@/audience/hooks/use-contract-index-action";
import { useRemoveContractIndex } from "@/audience/hooks/use-remove-contract-index";
import {
  formatCount,
  PHASE_PRESENTATION,
  progressPercent,
} from "@/audience/utils/contract-index";
import { removedMessage } from "@/audience/utils/contract-index-remove";

export interface ContractIndexStatusProps {
  orgId: string | null;
  /** The index as create returned it; replaced by the polled list's copy. */
  created: ContractIndexView;
}

/**
 * After submit: the index's phase, events indexed and progress, kept fresh,
 * with Stop / Resume / Remove, and the retry state (Retry lives in the failed
 * alert). Once removed, it says what was deleted instead.
 */
export function ContractIndexStatus({
  orgId,
  created,
}: ContractIndexStatusProps) {
  const listQuery = useQuery({
    ...contractIndexQueries.indexes(orgId),
    enabled: Boolean(orgId),
  });
  const action = useContractIndexAction(orgId);
  const answered = action.result?.id === created.id ? action.result : null;
  const index =
    listQuery.data?.find((i) => i.id === created.id) ?? answered ?? created;
  const removal = useRemoveContractIndex(orgId);
  const percent = progressPercent(index.progress);

  if (removal.removed?.id === created.id) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        {removedMessage(index, removal.removed.result)}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <Icon
          icon={CheckmarkCircle02Icon}
          className="mt-0.5 size-5 text-success"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-semibold text-foreground">
            Indexing {index.label ?? index.contractName ?? "your contract"}
          </p>
          <p className="text-sm text-muted-foreground">
            You can close this window. Progress also shows in the Events tab,
            and indexed events land in each wallet&apos;s activity.
          </p>
        </div>
      </div>

      <Frame spacing="sm">
        <FramePanel>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ContractIndexPhaseBadge phase={index.phase} />
            <span className="text-sm text-foreground" aria-live="polite">
              {formatCount(index.eventsIndexed)} event
              {index.eventsIndexed === 1 ? "" : "s"} indexed
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {PHASE_PRESENTATION[index.phase].blurb}
          </p>
          {percent !== null && index.phase !== "live" ? (
            <div className="mt-3 flex items-center gap-3">
              <Progress
                value={percent}
                className="h-1.5"
                aria-label="Backfill progress"
              />
              <span className="w-10 shrink-0 text-right text-xs text-muted-foreground">
                {percent}%
              </span>
            </div>
          ) : null}
          {index.error &&
          index.phase !== "failed" &&
          index.error !== index.lastError ? (
            <p className="mt-2 text-xs text-destructive">{index.error}</p>
          ) : null}
          <div className="mt-3 flex flex-col gap-2 empty:hidden">
            <ContractIndexRetryNotice index={index} action={action} />
            <ContractIndexActions
              index={index}
              action={action}
              only={["stop", "resume"]}
              removal={removal}
            />
          </div>
          {index.events.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {index.events.map((event) => (
                <li key={event.topic0}>
                  {event.name} · {formatCount(event.count)}
                </li>
              ))}
            </ul>
          ) : null}
        </FramePanel>
      </Frame>
    </div>
  );
}
