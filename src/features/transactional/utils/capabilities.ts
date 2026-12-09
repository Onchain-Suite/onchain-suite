/*
 * Which parts of Transactional this backend serves. Templates, one-time codes
 * and settings ship after the email log, so the dashboard can reach a backend
 * that has none of them. Each part asks its own endpoint and hides itself on a
 * 404: an older backend has no such route (or, for `GET /emails/templates`,
 * reads "templates" as an email id and finds none, also a 404).
 */

export type Capability = "checking" | "available" | "missing";

export type TransactionalPart =
  | "templates"
  | "otp"
  | "settings"
  /* Drafted in migration/transactional-api-draft.md, not served yet. */
  | "layouts"
  | "triggers"
  | "simulator"
  | "templateFilter";

/**
 * A probe's outcome as a capability. Only a 404 hides a part. Anything else
 * that failed (401, 403, 422, a 500, no answer) means the route is there, or
 * may be: the part stays visible and its page says what went wrong.
 */
export function capabilityFrom(
  outcome: { ok: true } | { ok: false; status?: number },
  missingOn: readonly number[] = [404]
): Exclude<Capability, "checking"> {
  if (outcome.ok) return "available";
  return outcome.status !== undefined && missingOn.includes(outcome.status)
    ? "missing"
    : "available";
}

/** A part is shown once we know it is there. Hidden while checking, so it never appears then vanishes. */
export const isShown = (c: Capability): boolean => c === "available";
