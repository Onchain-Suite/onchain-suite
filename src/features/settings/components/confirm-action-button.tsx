import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

import {
  ConfirmActionDialog,
  type ConfirmActionDialogProps,
} from "./confirm-action-dialog";
import { useConfirmAction } from "@/settings/hooks/use-confirm-action";

interface ConfirmActionButtonProps extends Pick<
  ConfirmActionDialogProps,
  "title" | "description" | "confirmLabel" | "pending"
> {
  children: ReactNode;
  /** Accessible name for an icon-only trigger. */
  label?: string;
  disabled?: boolean;
  /** Runs on Confirm; call `done` once it succeeded to close the dialog. */
  onConfirm: (done: () => void) => void;
}

/** A ghost button that asks before it runs a destructive action. */
export function ConfirmActionButton({
  children,
  label,
  disabled,
  onConfirm,
  ...dialog
}: ConfirmActionButtonProps) {
  const action = useConfirmAction();
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={label}
        disabled={disabled}
        onClick={() => action.request(true)}
      >
        {children}
      </Button>
      <ConfirmActionDialog
        {...dialog}
        open={action.target !== null}
        onConfirm={() => action.confirm((_, done) => onConfirm(done))}
        onOpenChange={(open) => {
          if (!open) action.close();
        }}
      />
    </>
  );
}
