"use client";

import { memo } from "react";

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

import type { TagBackedList } from "@/audience/contracts";
import type { TagTarget } from "@/audience/types/audience-tags";

const DESTRUCTIVE_ACTION =
  "bg-destructive text-destructive-foreground hover:bg-destructive/90";

interface DeleteTagDialogProps {
  target: TagTarget | null;
  /** Lists the tag backs, once the server refused a plain delete. */
  backedLists: TagBackedList[] | null;
  pending: boolean;
  onClose: () => void;
  onConfirm: (force: boolean) => void;
}

/**
 * Delete a tag, two-step: a plain confirm, then a second "delete anyway" that
 * names the lists the tag backs.
 */
export const DeleteTagDialog = memo(function DeleteTagDialog({
  target,
  backedLists,
  pending,
  onClose,
  onConfirm,
}: DeleteTagDialogProps) {
  const force = Boolean(backedLists && backedLists.length > 0);
  return (
    <AlertDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent>
        {backedLists && backedLists.length > 0 ? (
          <AlertDialogHeader>
            <AlertDialogTitle>
              This tag defines who is in{" "}
              {backedLists.length === 1 ? "a list" : "some lists"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              “{target?.name}” defines who is in:{" "}
              {backedLists.map((l) => l.name).join(", ")}. Deleting it empties{" "}
              {backedLists.length === 1 ? "that list" : "those lists"}.
            </AlertDialogDescription>
          </AlertDialogHeader>
        ) : (
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{target?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the tag from every contact that carries it. The
              contacts themselves stay in your audience.
            </AlertDialogDescription>
          </AlertDialogHeader>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>
            {force ? "Keep the tag" : "Cancel"}
          </AlertDialogCancel>
          <AlertDialogAction
            className={DESTRUCTIVE_ACTION}
            disabled={pending}
            onClick={(e) => {
              e.preventDefault();
              onConfirm(force);
            }}
          >
            {pending ? "Deleting…" : force ? "Delete anyway" : "Delete tag"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
});
