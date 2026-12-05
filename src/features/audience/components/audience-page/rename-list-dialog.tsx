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

import type { AudienceSegment } from "@/audience/audience.service";

interface RenameListDialogProps {
  target: AudienceSegment | null;
  pending: boolean;
  onRename: (id: string, name: string) => void;
  onClose: () => void;
}

interface RenameListBodyProps {
  target: AudienceSegment | null;
  pending: boolean;
  onRename: (id: string, name: string) => void;
  onClose: () => void;
}

/** Mounted only while open, so the draft starts from the list's current name. */
function RenameListBody({
  target,
  pending,
  onRename,
  onClose,
}: RenameListBodyProps) {
  const [value, setValue] = useState(target?.name ?? "");
  const next = value.trim();
  const canSave = next.length > 0 && next !== target?.name;
  const submit = () => {
    if (target && canSave) onRename(target.id, next);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Rename list</DialogTitle>
        <DialogDescription>
          This renames the saved view. Its contacts and the tag behind it are
          untouched.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-1.5">
        <label
          htmlFor="rename-list-name"
          className="text-sm font-medium text-foreground"
        >
          Name
        </label>
        <Input
          id="rename-list-name"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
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
        <Button size="sm" disabled={pending || !canSave} onClick={submit}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Rename a list from its row action menu. */
export const RenameListDialog = memo(function RenameListDialog({
  target,
  pending,
  onRename,
  onClose,
}: RenameListDialogProps) {
  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <RenameListBody
          target={target}
          pending={pending}
          onRename={onRename}
          onClose={onClose}
        />
      </DialogContent>
    </Dialog>
  );
});
