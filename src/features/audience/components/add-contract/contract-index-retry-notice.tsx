"use client";

import { Alert02Icon, Clock01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/reui/alert";
import { Button } from "@/components/ui/button";

import type { ContractIndexView } from "@/audience/contracts";
import type { ContractIndexActionState } from "@/audience/hooks/use-contract-index-action";
import {
  indexRetryState,
  retryStateLabel,
} from "@/audience/utils/contract-index-retry";

export interface ContractIndexRetryNoticeProps {
  index: ContractIndexView;
  action: ContractIndexActionState;
  /** For tests; the clock the retry time is read against. */
  now?: number;
}

/**
 * An automatic retry scheduled or running ("Retrying (attempt 2 of 3) at
 * 3:05 PM"), a quiet line while the provider is backed off from, or the
 * index failed for good, with why and a Retry button.
 */
export function ContractIndexRetryNotice({
  index,
  action,
  now,
}: ContractIndexRetryNoticeProps) {
  const state = indexRetryState(index, now);
  if (!state) return null;

  if (state.kind === "failed") {
    return (
      <Alert variant="destructive">
        <Icon icon={Alert02Icon} />
        <AlertTitle>Indexing failed</AlertTitle>
        <AlertDescription>{state.message}</AlertDescription>
        {state.retryable ? (
          <AlertAction>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={action.pending !== null}
              onClick={() => action.run("retry", index.id)}
            >
              {action.pending === "retry" ? "Retrying…" : "Retry"}
            </Button>
          </AlertAction>
        ) : null}
      </Alert>
    );
  }

  if (state.kind === "backoff") {
    return (
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {retryStateLabel(state, now)}
      </p>
    );
  }

  return (
    <Alert variant="info">
      <Icon icon={Clock01Icon} />
      <AlertTitle>{retryStateLabel(state, now)}</AlertTitle>
      {index.lastError ? (
        <AlertDescription>{index.lastError}</AlertDescription>
      ) : null}
    </Alert>
  );
}
