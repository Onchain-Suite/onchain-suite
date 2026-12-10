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
import { Button, buttonVariants } from "@/components/ui/button";

import type { ContractIndexView } from "@/audience/contracts";
import type { RemoveContractIndexState } from "@/audience/hooks/use-remove-contract-index";
import {
  indexDisplayName,
  removeConfirmCopy,
} from "@/audience/utils/contract-index-remove";

export interface ContractIndexRemoveProps {
  index: ContractIndexView;
  removal: RemoveContractIndexState;
  /** While a Stop, Resume or Retry is in flight. */
  disabled?: boolean;
  size?: "sm" | "default";
}

/**
 * Remove: permanently delete the index and its events, behind a destructive
 * confirm. Styled apart from Stop (destructive text, its own wording) because
 * Stop keeps the events and this does not.
 */
export function ContractIndexRemove({
  index,
  removal,
  disabled = false,
  size = "sm",
}: ContractIndexRemoveProps) {
  const [confirming, setConfirming] = useState(false);
  const copy = removeConfirmCopy(index);

  return (
    <>
      <Button
        type="button"
        size={size}
        variant="ghost"
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        disabled={disabled || removal.pending}
        aria-label={`Remove ${indexDisplayName(index)} and delete its events`}
        onClick={() => setConfirming(true)}
      >
        {removal.pending ? "Removing…" : "Remove"}
      </Button>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{copy.title}</AlertDialogTitle>
            <AlertDialogDescription>{copy.body}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              onClick={() => {
                setConfirming(false);
                removal.remove(index);
              }}
            >
              {copy.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
