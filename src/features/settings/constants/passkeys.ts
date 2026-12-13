/** How long the passkey list is considered fresh. */
export const PASSKEYS_STALE_TIME_MS = 60 * 1000;

export const PASSKEY_TOASTS = {
  added: "Passkey added",
  renamed: "Passkey renamed",
  removed: "Passkey removed",
  emptyName: "Passkey name cannot be empty",
} as const;

export const PASSKEY_ERRORS = {
  add: "Failed to add passkey",
  rename: "Failed to rename passkey",
  remove: "Failed to delete passkey",
} as const;
