import type { PresendCheck } from "../contracts/presend";

export type PresendAction = "send" | "activate" | "save";

export interface PresendDialogProps {
  open: boolean;
  /** The check is still running. */
  loading?: boolean;
  checks: PresendCheck[];
  /** Which verb the primary button uses: Send / Activate / Save anyway. */
  action: PresendAction;
  /**
   * Warn codes that appeared after the user had already confirmed (a partial
   * or stale acknowledgement came back 409). Marked "New" so the second
   * review is not a blind re-click.
   */
  newCodes?: string[];
  /** Other validation errors a 422 carried next to the blocks. */
  otherErrors?: string[];
  onConfirm: () => void;
  onCancel: () => void;
  /** Automation only: a Send Email step's name, undefined when not found. */
  stepName?: (nodeId: string) => string | undefined;
  /** Automation only: close the review and focus that step. */
  onGoToStep?: (nodeId: string) => void;
}
