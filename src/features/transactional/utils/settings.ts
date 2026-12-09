import type { EmailSettings } from "../contracts";

/* Retention limits and the SMTP relay details shown on the Settings tab. Pure. */

export const RETENTION_LIMITS = {
  body_retention_days: { min: 1, max: 30, fallback: 30 },
  log_retention_days: { min: 30, max: 365, fallback: 365 },
} as const;

export type RetentionField = keyof typeof RETENTION_LIMITS;

/** A whole number of days within the field's range, from a stored value. */
export function clampRetention(field: RetentionField, raw: unknown): number {
  const { min, max, fallback } = RETENTION_LIMITS[field];
  if (typeof raw !== "number" || !Number.isFinite(raw)) return fallback;
  return Math.min(max, Math.max(min, Math.round(raw)));
}

/** Check a typed value: an error sentence, or the number of days to save. */
export function parseRetentionInput(
  field: RetentionField,
  input: string
): { ok: true; days: number } | { ok: false; error: string } {
  const { min, max } = RETENTION_LIMITS[field];
  const text = input.trim();
  if (!/^\d{1,4}$/.test(text)) {
    return { ok: false, error: `Enter a whole number of days, ${min}-${max}.` };
  }
  const days = Number(text);
  if (days < min || days > max) {
    return { ok: false, error: `Must be between ${min} and ${max} days.` };
  }
  return { ok: true, days };
}

/** Only the fields that changed, so a save never rewrites what it didn't touch. */
export function settingsPatch(
  saved: EmailSettings,
  next: EmailSettings
): Partial<EmailSettings> {
  const patch: Partial<EmailSettings> = {};
  if (saved.body_retention_days !== next.body_retention_days) {
    patch.body_retention_days = next.body_retention_days;
  }
  if (saved.log_retention_days !== next.log_retention_days) {
    patch.log_retention_days = next.log_retention_days;
  }
  return patch;
}

/** The SMTP relay, for apps that can only speak SMTP (brief NEW 6). */
export const SMTP_RELAY = {
  host: "smtp.onchainsuite.com",
  ports: [
    { port: 587, security: "STARTTLS" },
    { port: 465, security: "implicit TLS" },
  ],
  username: "onchainsuite",
  maxMessageMb: 10,
} as const;

/** Both typed values at once: the settings to save, or an error per field. */
export function parseRetentionForm(
  inputs: Record<RetentionField, string>
):
  | { ok: true; settings: EmailSettings }
  | { ok: false; errors: Partial<Record<RetentionField, string>> } {
  const body = parseRetentionInput(
    "body_retention_days",
    inputs.body_retention_days
  );
  const log = parseRetentionInput(
    "log_retention_days",
    inputs.log_retention_days
  );
  if (body.ok && log.ok) {
    return {
      ok: true,
      settings: {
        body_retention_days: body.days,
        log_retention_days: log.days,
      },
    };
  }
  const errors: Partial<Record<RetentionField, string>> = {};
  if (!body.ok) errors.body_retention_days = body.error;
  if (!log.ok) errors.log_retention_days = log.error;
  return { ok: false, errors };
}

/**
 * What the Email API enforces, as the backend serves it today (emails-API
 * reference, 2 Dec 2026). Shown as facts, not settings: none is adjustable
 * from the dashboard.
 */
export const SEND_LIMITS: readonly { label: string; value: string }[] = [
  { label: "Rate", value: "10 requests a second per key, bursts up to 100" },
  { label: "Over the rate", value: "429 with Retry-After" },
  { label: "Batch", value: "Up to 100 emails per POST /emails/batch" },
  { label: "Daily", value: "10,000 live recipients per UTC day" },
  { label: "Idempotency", value: "Idempotency-Key is honoured for 24 hours" },
  { label: "Scheduling", value: "Up to 72 hours ahead" },
  { label: "Size", value: "HTML and text up to 1,000,000 characters each" },
  { label: "Attachments", value: "Up to 10 MB in total" },
];
