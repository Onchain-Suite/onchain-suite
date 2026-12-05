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

export interface ArchiveTemplateDialogProps {
  open: boolean;
  name: string;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * Archiving is a soft delete: the template leaves the list and new sends by
 * it are refused, but its versions stay readable so the log still shows what
 * old emails were sent with. Never one click.
 */
export function ArchiveTemplateDialog({
  open,
  name,
  pending,
  onConfirm,
  onClose,
}: ArchiveTemplateDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Archive this template?</DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">{name}</span> will
            leave the list, and sends that name it will be refused. Emails
            already sent keep showing the version they used.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={pending}>
            Keep it
          </Button>
          <Button variant="destructive" disabled={pending} onClick={onConfirm}>
            {pending ? "Archiving…" : "Archive"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
