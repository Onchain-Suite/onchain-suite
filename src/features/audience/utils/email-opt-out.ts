import { SUPPRESSED_TAG_NAME } from "@/audience/constants/audience-page";
import type { AudienceProfileAttributes } from "@/audience/contracts";
import { normalizeTags } from "@/audience/utils/contact-identity";

/**
 * Why a contact's email will not be mailed although the address is on file:
 * `suppressed` (hard bounce, complaint or manual) or `unsubscribed` (the
 * unsubscribe link). Same names and order as the backend's
 * `unsendableReason`, so a contact flagged both ways reads as suppressed.
 */
export type EmailOptOut = "suppressed" | "unsubscribed";

const readAttributes = (input: unknown): AudienceProfileAttributes | null => {
  if (!input || typeof input !== "object") return null;
  const { attributes } = input as { attributes?: unknown };
  return attributes &&
    typeof attributes === "object" &&
    !Array.isArray(attributes)
    ? (attributes as AudienceProfileAttributes)
    : null;
};

/**
 * The opt-out on a profile row, or null when nothing stops an email. The
 * server's `channels.email` stays true for these contacts, so reachability
 * has to subtract this (see `profileReach`). Reads `attributes`
 * (`include=attributes`) and the `suppressed-email` tag (`include=tags`).
 */
export function emailOptOut(input: unknown): EmailOptOut | null {
  const attrs = readAttributes(input);
  const tags =
    input && typeof input === "object"
      ? normalizeTags((input as { tags?: unknown }).tags)
      : [];
  if (attrs?.suppressed === true || tags.includes(SUPPRESSED_TAG_NAME)) {
    return "suppressed";
  }
  if (attrs?.emailUnsubscribed === true) return "unsubscribed";
  return null;
}

/** The short label for an opted-out email channel. */
export const EMAIL_OPT_OUT_LABEL: Record<EmailOptOut, string> = {
  suppressed: "Suppressed",
  unsubscribed: "Unsubscribed",
};

/**
 * The email row's status in the contact drawer: the address (or that it is
 * ZK-protected), led by why it is off when the contact opted out.
 */
export function emailChannelStatus(
  email: string | undefined,
  optOut: EmailOptOut | null
): string {
  const shown = email ?? "ZK-protected · identity hidden";
  return optOut ? `${EMAIL_OPT_OUT_LABEL[optOut]} · ${shown}` : shown;
}
