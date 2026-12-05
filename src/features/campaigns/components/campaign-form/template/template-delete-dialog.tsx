import { RefreshIcon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface TemplateDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  canDelete: boolean;
  pending: boolean;
  onConfirm: () => void;
}

export function TemplateDeleteDialog({
  open,
  onOpenChange,
  title,
  canDelete,
  pending,
  onConfirm,
}: TemplateDeleteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete template</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Delete{" "}
          <span className="font-medium text-foreground">
            {title || "this template"}
          </span>
          ? This can&apos;t be undone.
        </p>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="rounded-xl"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="rounded-xl"
            disabled={!canDelete || pending}
            onClick={onConfirm}
          >
            {pending ? (
              <Icon icon={RefreshIcon} className="h-4 w-4 animate-spin" />
            ) : (
              "Delete"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
