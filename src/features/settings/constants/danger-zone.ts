/** What the person types to unlock the final delete button. */
export const DELETE_CONFIRM_WORD = "DELETE";

/** Error code (or message fragment) for an owner of a workspace with members. */
export const TRANSFER_OWNERSHIP_REQUIRED = "TRANSFER_OWNERSHIP_REQUIRED";

export const DELETE_ACCOUNT_COPY = {
  deleted: "Your account has been deleted",
  failed: "Failed to delete account",
  transferOwnership:
    "You own a workspace that still has other members. Transfer ownership (Settings → Account → Team members) or remove the members first, then try again.",
} as const;
