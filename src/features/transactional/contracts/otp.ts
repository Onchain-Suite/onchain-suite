/*
 * Wire contract for one-time codes (`POST /emails/otp`). Mirrors the "Full
 * transactional email on staging" brief, NEW 2 (2 Dec 2026). Types only. The
 * dashboard never sends one; it shows the shape and previews the built-in
 * layout.
 */

export type OtpPurpose =
  "sign_in" | "sign_up" | "verify_email" | "reset_password" | "confirm_action";

export interface SendOtpInput {
  from: string;
  to: string;
  /** 4-10 characters, `[A-Za-z0-9]`. Digits are recommended. */
  code: string;
  brand: string;
  expires_in_minutes: number;
  purpose: OtpPurpose;
  link?: string;
  locale?: string;
  /** Render a template instead of the built-in layout. */
  template?: { id: string; variables?: Record<string, string> };
}

/** `POST /emails/otp` → `data`. */
export interface SendOtpResult {
  id: string;
}
