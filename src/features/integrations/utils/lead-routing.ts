import { isJsonObject } from "@/lib/utils";

import type {
  LeadConsentMode,
  LeadRoutingBody,
  LeadRoutingView,
} from "../contracts";

/* The list and tags a lead capture source's leads get (Meta Lead Ads forms,
 * Calendly bookings): reading a rule off the wire and checking tags before a
 * save. Pure: no React, no network. */

/** The backend's limits on a routing rule (onchain-backend PR 1216). */
export const ROUTING_MAX_TAGS = 20;
export const ROUTING_MAX_TAG_LENGTH = 64;

const str = (v: unknown): string | null =>
  typeof v === "string" && v ? v : null;

export const toTags = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((t): t is string => typeof t === "string") : [];

/** A rule, with no list and no tags for anything missing. */
export function toRoutingRule(raw: unknown): LeadRoutingBody {
  const r = isJsonObject(raw) ? raw : {};
  return { listId: str(r.listId), tags: toTags(r.tags) };
}

/** A count the server sent, or zero. */
export const toCount = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;

export const toNullableString = str;

const CONSENT_MODES: readonly LeadConsentMode[] = [
  "checkbox",
  "every_submission",
];

/** A stored consent mode; anything else is null (inherit, or `checkbox` on
 *  the default). */
export const toLeadConsentMode = (v: unknown): LeadConsentMode | null =>
  CONSENT_MODES.find((m) => m === v) ?? null;

/** An Acuity or WordPress rule: list, tags and consent mode. */
export function toLeadRoutingView(raw: unknown): LeadRoutingView {
  const r = isJsonObject(raw) ? raw : {};
  return { ...toRoutingRule(r), consentMode: toLeadConsentMode(r.consentMode) };
}

/** The mode that applies to a form: its own, else the default's, else
 *  `checkbox`. A form's mode overrides the default's (API.md shared rules). */
export const effectiveConsentMode = (
  own: LeadConsentMode | null,
  fallback: LeadConsentMode | null
): LeadConsentMode => own ?? fallback ?? "checkbox";

/**
 * What the "count every lead as opted in" switch writes. On is always
 * `every_submission`. Off is null (follow the default) unless the default
 * itself counts every lead, where null would inherit that and leave the
 * switch on: then it pins `checkbox`. The default row passes no fallback,
 * so its off is null, the server's `checkbox`.
 */
export function consentModeForSwitch(
  on: boolean,
  fallback: LeadConsentMode | null = null
): LeadConsentMode | null {
  if (on) return "every_submission";
  return fallback === "every_submission" ? "checkbox" : null;
}

/** Why these tags cannot be saved, or null. Commas never get here: they
 *  split the typed text into tags. */
export function routingTagsError(tags: readonly string[]): string | null {
  if (tags.length > ROUTING_MAX_TAGS) return `Up to ${ROUTING_MAX_TAGS} tags.`;
  if (tags.some((t) => t.length > ROUTING_MAX_TAG_LENGTH))
    return `Keep each tag under ${ROUTING_MAX_TAG_LENGTH} characters.`;
  return null;
}

/** Same list and the same tags in the same order. */
export const sameRouting = (a: LeadRoutingBody, b: LeadRoutingBody): boolean =>
  a.listId === b.listId && a.tags.join(",") === b.tags.join(",");

const count = new Intl.NumberFormat("en-US");

/** "42 leads, last 3h ago", or "No bookings yet". `relative` formats the
 *  time (the app's `formatRelativeTime`), passed in to keep this pure. */
export function activityLine(
  n: number,
  noun: readonly [singular: string, plural: string],
  last: string | null,
  relative: (iso: string) => string
): string {
  if (n === 0 && !last) return `No ${noun[1]} yet`;
  const head = `${count.format(n)} ${n === 1 ? noun[0] : noun[1]}`;
  return last ? `${head}, last ${relative(last)}` : head;
}
