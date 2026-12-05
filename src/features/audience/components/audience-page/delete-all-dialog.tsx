import { memo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import { DELETE_CONFIRM_WORD } from "@/audience/constants/audience-page";

interface DeleteAllDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  total: number;
  pending: boolean;
  onConfirm: () => void;
}

interface DeleteAllBodyProps {
  total: number;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Mounted only while the dialog is open, so the typed word starts empty each time. */
function DeleteAllBody({
  total,
  pending,
  onCancel,
  onConfirm,
}: DeleteAllBodyProps) {
  const [confirmText, setConfirmText] = useState("");
  return (
    <>
      <DialogHeader>
        <DialogTitle>Delete all {total.toLocaleString()} contacts?</DialogTitle>
        <DialogDescription>
          This permanently removes every contact in this workspace, along with
          their tags and list memberships. It can&apos;t be undone.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-3">
        <label
          htmlFor="delete-all-confirm"
          className="text-xs font-medium text-muted-foreground"
        >
          Type{" "}
          <span className="font-semibold text-foreground">
            {DELETE_CONFIRM_WORD}
          </span>{" "}
          to confirm
        </label>
        <Input
          id="delete-all-confirm"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder={DELETE_CONFIRM_WORD}
          autoComplete="off"
        />
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={pending}>
          Keep my contacts
        </Button>
        <Button
          variant="destructive"
          disabled={
            confirmText.trim() !== DELETE_CONFIRM_WORD || pending || total <= 0
          }
          onClick={onConfirm}
        >
          {pending ? "Deleting…" : `Delete ${total.toLocaleString()} contacts`}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Typed-confirmation dialog for deleting every contact (OWNER/ADMIN). */
export const DeleteAllDialog = memo(function DeleteAllDialog({
  open,
  onOpenChange,
  total,
  pending,
  onConfirm,
}: DeleteAllDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DeleteAllBody
          total={total}
          pending={pending}
          onCancel={() => onOpenChange(false)}
          onConfirm={onConfirm}
        />
      </DialogContent>
    </Dialog>
  );
});
