import { isJsonObject } from "@/lib/utils";

import type { LeadAdsEndpoint, LeadAdsForm } from "../contracts";

/* Google Lead Ads: reading the server's answers, the key mask and when to
 * keep looking for Google's test data. Pure: no React, no network. */

/** While waiting for "Send test data", look this often... */
export const LEAD_ADS_POLL_MS = 5_000;
/** ...for this long, then stop and offer "Check again". */
export const LEAD_ADS_WAIT_MS = 120_000;

const str = (v: unknown): string | null =>
  typeof v === "string" && v ? v : null;

/** The endpoint, or null when there is none yet (or the body is malformed). */
export function toLeadAdsEndpoint(raw: unknown): LeadAdsEndpoint | null {
  if (!isJsonObject(raw)) return null;
  const url = str(raw.url);
  const key = str(raw.key);
  if (!url || !key) return null;
  return {
    url,
    key,
    createdAt: str(raw.createdAt) ?? "",
    lastDeliveryAt: str(raw.lastDeliveryAt),
    deliveries:
      typeof raw.deliveries === "number" && raw.deliveries > 0
        ? raw.deliveries
        : 0,
    lastTestAt: str(raw.lastTestAt),
  };
}

export function toLeadAdsForm(raw: unknown): LeadAdsForm | null {
  if (!isJsonObject(raw) || typeof raw.formId !== "string") return null;
  return {
    formId: raw.formId,
    campaignName: str(raw.campaignName),
    lastLeadAt: str(raw.lastLeadAt),
    leads: typeof raw.leads === "number" && raw.leads > 0 ? raw.leads : 0,
    listId: str(raw.listId),
    tags: Array.isArray(raw.tags)
      ? raw.tags.filter((t): t is string => typeof t === "string")
      : [],
  };
}

export function toLeadAdsForms(raw: unknown): LeadAdsForm[] {
  const list = isJsonObject(raw) && Array.isArray(raw.forms) ? raw.forms : [];
  return list.flatMap((f) => {
    const form = toLeadAdsForm(f);
    return form ? [form] : [];
  });
}

/** Has Google reached the URL at all, test or real? */
export const hasHeardFromGoogle = (e: LeadAdsEndpoint): boolean =>
  e.lastTestAt !== null || e.lastDeliveryAt !== null || e.deliveries > 0;

/**
 * How long to wait before reading the endpoint again: every 5s while the
 * person waits for test data, false once Google has sent something or the two
 * minutes since `waitStartedAt` are up (or nobody is waiting).
 */
export function leadAdsPollInterval(
  endpoint: LeadAdsEndpoint | null | undefined,
  waitStartedAt: number | null,
  now: number
): number | false {
  if (!endpoint || waitStartedAt === null) return false;
  if (hasHeardFromGoogle(endpoint)) return false;
  if (now - waitStartedAt >= LEAD_ADS_WAIT_MS) return false;
  return LEAD_ADS_POLL_MS;
}

export type LeadAdsWaitState = "waiting" | "received" | "timed-out" | "idle";

export interface LeadAdsWait {
  /** A wait window has been started (create, rotate, open, Check again). */
  started: boolean;
  /** Its two minutes are up. */
  expired: boolean;
}

export function leadAdsWaitState(
  endpoint: LeadAdsEndpoint,
  { started, expired }: LeadAdsWait
): LeadAdsWaitState {
  if (hasHeardFromGoogle(endpoint)) return "received";
  if (!started) return "idle";
  return expired ? "timed-out" : "waiting";
}

/** The key with all but its last four characters hidden. */
export function maskKey(key: string): string {
  if (key.length <= 4) return "••••";
  return `${"•".repeat(Math.min(12, key.length - 4))}${key.slice(-4)}`;
}

/** Tags typed as "vip, google ads" to a clean, de-duplicated list. */
export function parseTags(input: string): string[] {
  const seen = new Set<string>();
  for (const t of input.split(",")) {
    const tag = t.trim();
    if (tag) seen.add(tag);
  }
  return [...seen];
}
