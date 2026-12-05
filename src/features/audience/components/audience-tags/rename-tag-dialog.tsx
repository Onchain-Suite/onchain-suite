"use client";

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

import type { TagTarget } from "@/audience/types/audience-tags";

interface RenameTagDialogProps {
  target: TagTarget | null;
  pending: boolean;
  onClose: () => void;
  onSubmit: (name: string) => void;
}

interface RenameTagFormProps {
  currentName: string;
  pending: boolean;
  onClose: () => void;
  onSubmit: (name: string) => void;
}

/** The form body; mounted per open, so the draft starts at the current name. */
function RenameTagForm({
  currentName,
  pending,
  onClose,
  onSubmit,
}: RenameTagFormProps) {
  const [value, setValue] = useState(currentName);
  const next = value.trim();
  const canSave = next.length > 0 && next !== currentName;
  return (
    <>
      <div className="space-y-1.5">
        <label
          htmlFor="rename-tag-name"
          className="text-sm font-medium text-foreground"
        >
          Name
        </label>
        <Input
          id="rename-tag-name"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && canSave) onSubmit(next);
          }}
          className="h-10 rounded-lg"
        />
      </div>
      <DialogFooter>
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button
          size="sm"
          disabled={pending || !canSave}
          onClick={() => onSubmit(next)}
        >
          {pending ? "Saving…" : "Save"}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Rename a tag in place (the id is stable, so lists built on it keep working). */
export const RenameTagDialog = memo(function RenameTagDialog({
  target,
  pending,
  onClose,
  onSubmit,
}: RenameTagDialogProps) {
  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rename tag</DialogTitle>
          <DialogDescription>
            This renames the tag everywhere it&apos;s used - lists built on it
            keep working.
          </DialogDescription>
        </DialogHeader>
        {target ? (
          <RenameTagForm
            key={target.id}
            currentName={target.name}
            pending={pending}
            onClose={onClose}
            onSubmit={onSubmit}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
});
