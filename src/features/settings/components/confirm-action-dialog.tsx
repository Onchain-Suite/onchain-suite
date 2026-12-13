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

const DESTRUCTIVE_ACTION =
  "bg-destructive text-destructive-foreground hover:bg-destructive/90";

export interface ConfirmActionDialogProps {
  open: boolean;
  title: string;
  description: string;
  /** The destructive button, e.g. "Remove". */
  confirmLabel: string;
  /** The request is in flight: both buttons lock and Escape is ignored. */
  pending: boolean;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}

/**
 * "Are you sure?" step before a destructive action. Nothing runs until
 * Confirm is pressed; Cancel and Escape only close it. The dialog stays open
 * while the request is pending, so a failure leaves it there for a retry.
 */
export function ConfirmActionDialog({
  open,
  title,
  description,
  confirmLabel,
  pending,
  onConfirm,
  onOpenChange,
}: ConfirmActionDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className={DESTRUCTIVE_ACTION}
            disabled={pending}
            onClick={(e) => {
              // Keep the dialog open until the request settles.
              e.preventDefault();
              onConfirm();
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
