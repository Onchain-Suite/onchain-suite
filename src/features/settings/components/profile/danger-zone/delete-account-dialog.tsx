"use client";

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
import { Label } from "@/components/ui/label";

import WorkspaceLossNotice from "./workspace-loss-notice";
import { DELETE_CONFIRM_WORD } from "@/settings/constants/danger-zone";
import type { DeleteAccountController } from "@/settings/hooks/use-delete-account";

interface DeleteAccountDialogProps {
  controller: DeleteAccountController;
}

const DeleteAccountDialog = ({ controller }: DeleteAccountDialogProps) => (
  <Dialog open={controller.open} onOpenChange={controller.setOpen}>
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle className="text-xl font-medium">
          Delete your account?
        </DialogTitle>
        <DialogDescription>
          This permanently deletes your account and any workspace where you are
          the only member. This cannot be undone.
        </DialogDescription>
      </DialogHeader>
      <WorkspaceLossNotice workspaces={controller.workspaces} />
      <div className="space-y-2">
        <Label htmlFor="delete-account-confirm">
          Type <span className="font-semibold">{DELETE_CONFIRM_WORD}</span> to
          confirm
        </Label>
        <Input
          id="delete-account-confirm"
          value={controller.confirmText}
          onChange={(e) => controller.setConfirmText(e.target.value)}
          placeholder={DELETE_CONFIRM_WORD}
          autoComplete="off"
        />
      </div>
      <DialogFooter>
        <Button
          variant="outline"
          onClick={() => controller.setOpen(false)}
          disabled={controller.pending}
        >
          Keep my account
        </Button>
        <Button
          variant="destructive"
          disabled={!controller.canConfirm}
          onClick={controller.confirm}
        >
          {controller.pending ? "Deleting…" : "Delete forever"}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

export default DeleteAccountDialog;
