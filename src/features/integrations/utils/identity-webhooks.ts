import { formatRelativeTime } from "@/lib/date";
import { isJsonObject } from "@/lib/utils";

import type { IdentityWebhook } from "../contracts";

/*
 * Pure rules for an identity provider's live-updates webhook: reading the
 * server's answer and saying where the setup stands. No React, no network.
 */

/** No secret saved, saved but nothing in yet, or events arriving. */
export type IdentityWebhookState = "unset" | "waiting" | "receiving";

/** The server's answer as an IdentityWebhook, or null when it has no URL. */
export function toIdentityWebhook(raw: unknown): IdentityWebhook | null {
  if (!isJsonObject(raw)) return null;
  const url = typeof raw.url === "string" ? raw.url.trim() : "";
  if (!url) return null;
  const last =
    typeof raw.lastReceivedAt === "string" && raw.lastReceivedAt.trim()
      ? raw.lastReceivedAt
      : null;
  return {
    url,
    secretSet: raw.secretSet === true,
    lastReceivedAt: last,
    events: Array.isArray(raw.events)
      ? raw.events.filter(
          (e): e is string => typeof e === "string" && e.trim() !== ""
        )
      : [],
  };
}

export function identityWebhookState(
  w: IdentityWebhook | null | undefined
): IdentityWebhookState {
  if (!w?.secretSet) return "unset";
  return w.lastReceivedAt ? "receiving" : "waiting";
}

/** The status line under the steps, or null before a secret is saved. */
export function identityWebhookStatus(
  w: IdentityWebhook | null | undefined
): string | null {
  const state = identityWebhookState(w);
  if (state === "unset") return null;
  if (state === "waiting") return "Waiting for the first event";
  const when = formatRelativeTime(w?.lastReceivedAt);
  return when ? `Last event ${when}` : "Waiting for the first event";
}
