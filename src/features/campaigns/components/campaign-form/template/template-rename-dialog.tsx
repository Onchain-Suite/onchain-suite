import { RefreshIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface TemplateRenameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialName: string;
  hasTarget: boolean;
  pending: boolean;
  onSave: (name: string) => void;
}

interface RenameFormProps {
  initialName: string;
  hasTarget: boolean;
  pending: boolean;
  onCancel: () => void;
  onSave: (name: string) => void;
}

/** Mounts with the dialog, so the draft name resets on every open. */
function RenameForm({
  initialName,
  hasTarget,
  pending,
  onCancel,
  onSave,
}: RenameFormProps) {
  const [value, setValue] = useState(initialName);
  return (
    <>
      <div className="space-y-2">
        <div className="text-sm font-medium text-foreground">Template name</div>
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="h-10 rounded-xl bg-background"
        />
      </div>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          className="rounded-xl"
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="button"
          className="rounded-xl"
          disabled={!hasTarget || value.trim().length === 0 || pending}
          onClick={() => onSave(value.trim())}
        >
          {pending ? (
            <Icon icon={RefreshIcon} className="h-4 w-4 animate-spin" />
          ) : (
            "Save"
          )}
        </Button>
      </DialogFooter>
    </>
  );
}

export function TemplateRenameDialog({
  open,
  onOpenChange,
  initialName,
  hasTarget,
  pending,
  onSave,
}: TemplateRenameDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rename template</DialogTitle>
        </DialogHeader>
        <RenameForm
          initialName={initialName}
          hasTarget={hasTarget}
          pending={pending}
          onCancel={() => onOpenChange(false)}
          onSave={onSave}
        />
      </DialogContent>
    </Dialog>
  );
}
