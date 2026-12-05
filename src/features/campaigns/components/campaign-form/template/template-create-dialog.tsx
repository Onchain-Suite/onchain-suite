import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface TemplateCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialName: string;
  /** Undefined when the parent cannot open the editor; disables Continue. */
  onContinue?: (name: string) => void;
}

interface CreateNameFormProps {
  initialName: string;
  onCancel: () => void;
  onContinue?: (name: string) => void;
}

/** Mounts with the dialog, so the draft name resets on every open. */
function CreateNameForm({
  initialName,
  onCancel,
  onContinue,
}: CreateNameFormProps) {
  const [name, setName] = useState(initialName);
  return (
    <>
      <div className="space-y-2">
        <div className="text-sm font-medium text-foreground">Template name</div>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Welcome series – Email 1"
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
          disabled={!onContinue || name.trim().length === 0}
          onClick={() => onContinue?.(name.trim())}
        >
          Continue
        </Button>
      </DialogFooter>
    </>
  );
}

export function TemplateCreateDialog({
  open,
  onOpenChange,
  initialName,
  onContinue,
}: TemplateCreateDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Name your template</DialogTitle>
        </DialogHeader>
        <CreateNameForm
          initialName={initialName}
          onCancel={() => onOpenChange(false)}
          onContinue={onContinue}
        />
      </DialogContent>
    </Dialog>
  );
}
