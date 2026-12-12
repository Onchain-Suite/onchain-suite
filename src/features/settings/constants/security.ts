// 2FA UI enabled to match the reference settings page: surfaces the 2FA status
// row + enable/manage flow. The backend flows (/auth/two-factor/*) are unchanged.
export const TWO_FACTOR_ENABLED = true;

/** How long the security status (owner-only 2FA gate) stays fresh. */
export const SECURITY_STATUS_STALE_TIME_MS = 60_000;

/** The backend's minimum length for a new password. */
export const PASSWORD_MIN_LENGTH = 8;

export const PASSWORD_TOASTS = {
  missingFields: "Please fill in both password fields",
  changed: "Password changed successfully",
  failed: "Failed to change password",
  /** Fallback when the auth server refuses the change without a message. */
  refused: "Couldn't change your password",
} as const;
