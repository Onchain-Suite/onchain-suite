import { PASSWORD_MIN_LENGTH } from "@/settings/constants/security";

export interface PasswordChangeDraft {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

/** A message per field that fails; a valid field has no key. */
export type PasswordChangeErrors = Partial<
  Record<keyof PasswordChangeDraft, string>
>;

/**
 * Client-side rules, mirroring the backend (new password at least
 * {@link PASSWORD_MIN_LENGTH} characters). Passwords are never trimmed: a
 * leading or trailing space is part of the secret.
 */
export function validatePasswordChange(
  draft: PasswordChangeDraft
): PasswordChangeErrors {
  const errors: PasswordChangeErrors = {};
  const { currentPassword, newPassword, confirmPassword } = draft;

  if (!currentPassword) errors.currentPassword = "Enter your current password";

  if (!newPassword) errors.newPassword = "Enter a new password";
  else if (newPassword.trim().length === 0)
    errors.newPassword = "Password can't be only spaces";
  else if (newPassword.length < PASSWORD_MIN_LENGTH)
    errors.newPassword = `Use at least ${PASSWORD_MIN_LENGTH} characters`;
  else if (newPassword === currentPassword)
    errors.newPassword = "Use a different password from your current one";

  if (!confirmPassword) errors.confirmPassword = "Confirm your new password";
  else if (confirmPassword !== newPassword)
    errors.confirmPassword = "Passwords do not match";

  return errors;
}

export const hasPasswordErrors = (errors: PasswordChangeErrors): boolean =>
  Object.keys(errors).length > 0;

/** better-auth resolves a refused change as `{ error }`; this makes it a throw. */
export class PasswordChangeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PasswordChangeError";
  }
}
