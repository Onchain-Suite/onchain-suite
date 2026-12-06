import { TOTP_CODE_LENGTH } from "../constants/two-factor";
import type { TwoFactorAction } from "../types/two-factor";

interface TwoFactorErrorLike {
  message?: string;
  statusText?: string;
  code?: string;
  status?: number;
}

/**
 * Surface the real reason instead of a blanket "An error occurred": prefer the
 * server message, then a status/code, so a rejected password, a passwordless
 * account, or a disabled 2FA route each read differently in the UI.
 */
export const twoFactorErrorMessage = (
  err: unknown,
  fallback: string
): string => {
  if (err && typeof err === "object") {
    const e = err as TwoFactorErrorLike;
    if (e.message) return e.message;
    if (e.statusText) return e.statusText;
    if (e.code) return `2FA error: ${e.code}`;
    if (typeof e.status === "number") return `Request failed (${e.status})`;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
};

/** Keep digits only and cap at the TOTP length (paste/typing sanitizer). */
export const sanitizeTotpCode = (raw: string): string =>
  raw.replace(/[^0-9]/g, "").slice(0, TOTP_CODE_LENGTH);

/** True when `code` is a full-length TOTP code. */
export const isCompleteTotpCode = (code: string): boolean =>
  code.length === TOTP_CODE_LENGTH;

/**
 * Manual-entry secret from an `otpauth://` URI, for authenticator apps that
 * cannot scan the QR code. Empty when the URI is missing or malformed.
 */
export const extractTotpSecret = (totpURI: string): string => {
  if (!totpURI) return "";
  try {
    return new URL(totpURI).searchParams.get("secret") ?? "";
  } catch {
    return "";
  }
};

/**
 * OAuth-only accounts (no password) enable 2FA without confirming one; the
 * backend's better-auth `allowPasswordless` skips the check for them.
 */
export const canSkipPasswordStep = (
  action: TwoFactorAction,
  hasPassword: boolean
): boolean => action === "enable" && !hasPassword;
