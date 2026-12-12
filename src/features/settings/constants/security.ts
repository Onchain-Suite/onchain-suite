// 2FA UI enabled to match the reference settings page: surfaces the 2FA status
// row + enable/manage flow. The backend flows (/auth/two-factor/*) are unchanged.
export const TWO_FACTOR_ENABLED = true;

/** How long the security status (owner-only 2FA gate) stays fresh. */
export const SECURITY_STATUS_STALE_TIME_MS = 60_000;

export const PASSWORD_TOASTS = {
  missingFields: "Please fill in both password fields",
  changed: "Password changed successfully",
  failed: "Failed to change password",
} as const;
