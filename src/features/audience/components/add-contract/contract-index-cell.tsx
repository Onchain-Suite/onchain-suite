"use client";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { ContractIndexActions } from "./contract-index-actions";
import { ContractIndexPhaseBadge } from "./contract-index-phase-badge";
import type { ContractIndexView } from "@/audience/contracts";
import { useContractIndexAction } from "@/audience/hooks/use-contract-index-action";
import { useRemoveContractIndex } from "@/audience/hooks/use-remove-contract-index";
import { formatCount, progressPercent } from "@/audience/utils/contract-index";
import {
  indexRetryState,
  retryStateLabel,
} from "@/audience/utils/contract-index-retry";

/**
 * The Indexing column: phase, events indexed and, while backfilling,
 * progress; the retry state or why it failed; Stop, Resume or Retry, and
 * Remove.
 */
export function ContractIndexCell({
  index,
}: {
  index: ContractIndexView | null;
}) {
  if (!index) {
    return <span className="text-ink-tertiary">Holders only</span>;
  }
  return <IndexedCell index={index} />;
}

function IndexedCell({ index }: { index: ContractIndexView }) {
  const { organizationId } = useAccountOrg();
  const action = useContractIndexAction(organizationId ?? null);
  const removal = useRemoveContractIndex(organizationId ?? null);
  const percent = progressPercent(index.progress);
  const retry = indexRetryState(index);
  const note =
    retry?.kind === "failed" ? retry.message : retryStateLabel(retry);

  return (
    <span className="flex min-w-0 flex-col gap-1.5">
      <span
        className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"
        title={index.error ?? undefined}
      >
        <ContractIndexPhaseBadge phase={index.phase} />
        <span className="truncate">
          {formatCount(index.eventsIndexed)} event
          {index.eventsIndexed === 1 ? "" : "s"}
          {index.phase === "backfilling" && percent !== null
            ? ` · ${percent}%`
            : ""}
        </span>
      </span>
      {note ? (
        <span
          className={
            retry?.kind === "failed"
              ? "line-clamp-2 text-xs text-destructive"
              : "line-clamp-2 text-xs text-muted-foreground"
          }
        >
          {note}
        </span>
      ) : null}
      <ContractIndexActions index={index} action={action} removal={removal} />
    </span>
  );
}
