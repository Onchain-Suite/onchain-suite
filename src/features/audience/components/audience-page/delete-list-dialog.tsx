import { memo, useState } from "react";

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

import type { AudienceSegment } from "@/audience/audience.service";
import type { DeleteSegmentVars } from "@/audience/types/audience-page";

interface DeleteListDialogProps {
  target: AudienceSegment | null;
  pending: boolean;
  onDelete: (vars: DeleteSegmentVars) => void;
  onClose: () => void;
}

interface DeleteListBodyProps {
  target: AudienceSegment | null;
  pending: boolean;
  onDelete: (vars: DeleteSegmentVars) => void;
}

const plural = (count: number | undefined) => (count === 1 ? "" : "s");

interface DeleteListDescriptionProps {
  target: AudienceSegment | null;
  alsoDeleteContacts: boolean;
}

function DeleteListDescription({
  target,
  alsoDeleteContacts,
}: DeleteListDescriptionProps) {
  const count = typeof target?.count === "number" ? target.count : undefined;
  if (alsoDeleteContacts) {
    return (
      <>
        This permanently deletes the list “{target?.name}”{" "}
        <span className="font-medium text-destructive">
          and its {count === undefined ? "" : count.toLocaleString()} contact
          {plural(count)}
        </span>
        . This can’t be undone.
      </>
    );
  }
  return (
    <>
      This removes the saved view “{target?.name}”.{" "}
      {count === undefined
        ? "The contacts in it stay in your audience."
        : `The ${count.toLocaleString()} contact${plural(count)} in it stay in your audience.`}
    </>
  );
}

/** Mounted only while open, so the "also delete contacts" opt-in starts off each time. */
function DeleteListBody({ target, pending, onDelete }: DeleteListBodyProps) {
  const [alsoDeleteContacts, setAlsoDeleteContacts] = useState(false);
  const count = typeof target?.count === "number" ? target.count : undefined;

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>Delete this list?</AlertDialogTitle>
        <AlertDialogDescription>
          <DeleteListDescription
            target={target}
            alsoDeleteContacts={alsoDeleteContacts}
          />
        </AlertDialogDescription>
      </AlertDialogHeader>
      <label className="mt-1 flex items-start gap-2.5 rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-sm">
        <input
          type="checkbox"
          checked={alsoDeleteContacts}
          disabled={pending}
          onChange={(e) => setAlsoDeleteContacts(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-destructive"
        />
        <span className="text-foreground">
          Also delete the {count === undefined ? "" : count.toLocaleString()}{" "}
          contact{plural(count)} in this list
          <span className="mt-0.5 block text-xs text-muted-foreground">
            Removes them from your entire audience, not just this list.
          </span>
        </span>
      </label>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
        <AlertDialogAction
          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          disabled={pending}
          onClick={(e) => {
            e.preventDefault();
            if (!target) return;
            onDelete({
              id: target.id,
              deleteContacts: alsoDeleteContacts,
              confirmCount: count,
            });
          }}
        >
          {pending
            ? "Deleting…"
            : alsoDeleteContacts
              ? "Delete list & contacts"
              : "Delete list"}
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
}

/** Delete a list: the saved view only by default, or its contacts too on opt-in. */
export const DeleteListDialog = memo(function DeleteListDialog({
  target,
  pending,
  onDelete,
  onClose,
}: DeleteListDialogProps) {
  return (
    <AlertDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent>
        <DeleteListBody target={target} pending={pending} onDelete={onDelete} />
      </AlertDialogContent>
    </AlertDialog>
  );
});
