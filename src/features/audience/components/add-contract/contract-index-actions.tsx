"use client";

import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

import type {
  ContractIndexAction,
  ContractIndexView,
} from "@/audience/contracts";
import type { ContractIndexActionState } from "@/audience/hooks/use-contract-index-action";
import { availableIndexActions } from "@/audience/utils/contract-index-retry";

interface ActionLabel {
  idle: string;
  busy: string;
}

const LABEL: Record<ContractIndexAction, ActionLabel> = {
  stop: { idle: "Stop", busy: "Stopping…" },
  resume: { idle: "Resume", busy: "Resuming…" },
  retry: { idle: "Retry", busy: "Retrying…" },
};

export interface ContractIndexActionsProps {
  index: ContractIndexView;
  action: ContractIndexActionState;
  /** Limit to these actions; the rest are rendered elsewhere. */
  only?: ContractIndexAction[];
  size?: "sm" | "default";
}

/** Stop (confirmed), Resume or Retry, whichever the index's phase allows. */
export function ContractIndexActions({
  index,
  action,
  only,
  size = "sm",
}: ContractIndexActionsProps) {
  const [confirmingStop, setConfirmingStop] = useState(false);
  const actions = availableIndexActions(index).filter(
    (a) => !only || only.includes(a)
  );
  if (actions.length === 0 && !action.error) return null;
  const name = index.label ?? index.contractName ?? "this contract";

  return (
    <span className="flex flex-col items-start gap-1">
      <span className="flex flex-wrap items-center gap-2">
        {actions.map((a) => (
          <Button
            key={a}
            type="button"
            size={size}
            variant={a === "stop" ? "outline" : "secondary"}
            disabled={action.pending !== null}
            aria-label={`${LABEL[a].idle} indexing ${name}`}
            onClick={() =>
              a === "stop" ? setConfirmingStop(true) : action.run(a, index.id)
            }
          >
            {action.pending === a ? LABEL[a].busy : LABEL[a].idle}
          </Button>
        ))}
      </span>
      {action.error ? (
        <span role="alert" className="text-xs text-destructive">
          {action.error}
        </span>
      ) : null}

      <AlertDialog open={confirmingStop} onOpenChange={setConfirmingStop}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Stop indexing {name}?</AlertDialogTitle>
            <AlertDialogDescription>
              New events stop arriving. The events already indexed stay in each
              wallet&apos;s activity, and you can resume later from where it
              stopped.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep indexing</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmingStop(false);
                action.run("stop", index.id);
              }}
            >
              Stop indexing
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </span>
  );
}
