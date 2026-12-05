import { finiteNumber } from "./audience-page-totals";

export interface DeleteAllFailure {
  /** True when the contact count changed under the user (refresh + reopen). */
  countMismatch: boolean;
  message: string;
}

/** Maps a delete-all error to the sentence the user sees. */
export function describeDeleteAllError(e: unknown): DeleteAllFailure {
  const msg = e instanceof Error ? e.message : "";
  if (/CONTACT_COUNT_MISMATCH/i.test(msg)) {
    return {
      countMismatch: true,
      message:
        "Your contact count just changed. We've refreshed it - reopen the dialog to confirm the new number.",
    };
  }
  if (/\b40[13]\b|FORBIDDEN|permission/i.test(msg)) {
    return {
      countMismatch: false,
      message: "Only workspace owners and admins can delete all contacts.",
    };
  }
  if (/\b404\b|not found/i.test(msg)) {
    return {
      countMismatch: false,
      message:
        "Bulk delete isn't available on the connected API yet. Update the backend, then try again.",
    };
  }
  return {
    countMismatch: false,
    message: "We couldn't delete the contacts. Please try again.",
  };
}

interface DeleteListResult {
  contactsDeleted?: unknown;
  contactsKept?: unknown;
}

const contactsLabel = (n: number) => `contact${n === 1 ? "" : "s"}`;

/** The toast after deleting a list, from how many contacts went or stayed. */
export function describeListDeleted(
  res: DeleteListResult | null | undefined
): string {
  const removed = finiteNumber(res?.contactsDeleted);
  if (typeof removed === "number" && removed > 0) {
    return `List deleted. ${removed.toLocaleString()} ${contactsLabel(removed)} removed from your audience.`;
  }
  const kept = finiteNumber(res?.contactsKept);
  return typeof kept === "number"
    ? `List deleted. ${kept.toLocaleString()} ${contactsLabel(kept)} kept in your audience.`
    : "List deleted. Your contacts were kept.";
}
