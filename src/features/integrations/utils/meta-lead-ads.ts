import { isJsonObject } from "@/lib/utils";

import type {
  LeadConsentMode,
  MetaLeadAdsForm,
  MetaLeadAdsFormList,
  MetaLeadAdsPage,
  MetaLeadAdsStatus,
  MetaLeadAdsSubscribedPage,
  MetaPageSubscriptionState,
} from "../contracts";
import { ConnectionsError } from "./connection-errors";
import {
  toCount,
  toNullableString as str,
  toRoutingRule,
} from "./lead-routing";

/* Meta Lead Ads: reading the server's answers and saying what its codes and
 * Page states mean. Pure: no React, no network. */

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

const SUBSCRIPTION_STATES: readonly MetaPageSubscriptionState[] = [
  "active",
  "missing",
  "unknown",
];

/** The live subscription check. A missing or unknown value reads as
 *  `unknown`, never as on or off. */
const toSubscription = (v: unknown): MetaPageSubscriptionState =>
  SUBSCRIPTION_STATES.find((s) => s === v) ?? "unknown";

const CONSENT_MODES: readonly LeadConsentMode[] = [
  "checkbox",
  "every_submission",
];

/** A form's consent mode; anything else is null, the default (`checkbox`). */
const toConsentMode = (v: unknown): LeadConsentMode | null =>
  CONSENT_MODES.find((m) => m === v) ?? null;

function toSubscribedPage(raw: unknown): MetaLeadAdsSubscribedPage | null {
  if (!isJsonObject(raw) || typeof raw.pageId !== "string") return null;
  return {
    pageId: raw.pageId,
    name: str(raw.name),
    subscribedAt: str(raw.subscribedAt) ?? "",
    leads: toCount(raw.leads),
    lastLeadAt: str(raw.lastLeadAt),
    lastError: str(raw.lastError),
    subscription: toSubscription(raw.subscription),
    parkedLeads: toCount(raw.parkedLeads),
  };
}

/** The status body; anything missing reads as not connected, no leads. */
export function toMetaLeadAdsStatus(raw: unknown): MetaLeadAdsStatus {
  const r = isJsonObject(raw) ? raw : {};
  const account = isJsonObject(r.account) ? r.account : null;
  return {
    configured: r.configured === true,
    connected: r.connected === true,
    account: account
      ? { userId: str(account.userId), name: str(account.name) }
      : null,
    tokenExpiresAt: str(r.tokenExpiresAt),
    reconnectRequired: r.reconnectRequired === true,
    pages: arr(r.pages).flatMap((p) => {
      const page = toSubscribedPage(p);
      return page ? [page] : [];
    }),
    leads: toCount(r.leads),
    lastLeadAt: str(r.lastLeadAt),
  };
}

export function toMetaPages(raw: unknown): MetaLeadAdsPage[] {
  const list = isJsonObject(raw) ? arr(raw.pages) : [];
  return list.flatMap((p) => {
    if (!isJsonObject(p) || typeof p.pageId !== "string") return [];
    return [
      {
        pageId: p.pageId,
        name: str(p.name),
        canReadLeads: p.canReadLeads === true,
        subscribed: p.subscribed === true,
        heldByAnotherWorkspace: p.heldByAnotherWorkspace === true,
      },
    ];
  });
}

export function toMetaForm(raw: unknown): MetaLeadAdsForm | null {
  if (!isJsonObject(raw) || typeof raw.formId !== "string") return null;
  return {
    formId: raw.formId,
    name: str(raw.name),
    pageId: str(raw.pageId),
    pageName: str(raw.pageName),
    status: str(raw.status),
    leads: toCount(raw.leads),
    lastLeadAt: str(raw.lastLeadAt),
    ...toRoutingRule(raw),
    consentMode: toConsentMode(raw.consentMode),
  };
}

export function toMetaForms(raw: unknown): MetaLeadAdsFormList {
  const r = isJsonObject(raw) ? raw : {};
  return {
    forms: arr(r.forms).flatMap((f) => {
      const form = toMetaForm(f);
      return form ? [form] : [];
    }),
    pagesUnavailable: arr(r.pagesUnavailable).filter(
      (id): id is string => typeof id === "string"
    ),
  };
}

/** What a failed Meta Lead Ads call means, per backend code. Null for a code
 *  with no copy of its own: show the server's message then. */
export function metaErrorMessage(code: string): string | null {
  switch (code) {
    case "META_LEAD_ADS_NOT_CONNECTED":
      return "Meta isn't connected to this workspace any more. Connect it again.";
    case "META_LEAD_ADS_RECONNECT_REQUIRED":
      return "Your Facebook sign-in has expired. Reconnect to manage Pages; Pages you already switched on keep sending leads.";
    case "META_GRAPH_ERROR":
      return "Meta didn't answer as expected. Try again in a minute.";
    case "META_PAGE_IN_USE":
      return "Another OnchainSuite workspace already receives this Page's leads. Switch it off there first.";
    case "META_PAGE_NOT_FOUND":
      return "That Page isn't one you manage any more. Reload the list.";
    case "META_PAGE_TASK_MISSING":
      return "You need the Advertise task on this Page to receive its leads. A Page admin can give it to you in Meta Business Suite.";
    case "META_LEAD_ADS_INVALID":
      return "That change wasn't accepted. Check the list still exists and each tag is under 64 characters.";
    default:
      return null;
  }
}

/** A failed Meta call as copy: ours for a known code, else the server's. */
export function metaErrorText(e: unknown): string {
  if (e instanceof ConnectionsError) {
    return metaErrorMessage(e.code) ?? e.message;
  }
  return e instanceof Error ? e.message : "Something went wrong.";
}

/** The token is gone: the Pages list cannot be read until a reconnect. */
export const needsMetaReconnect = (e: unknown): boolean =>
  e instanceof ConnectionsError &&
  e.code === "META_LEAD_ADS_RECONNECT_REQUIRED";

export interface MetaPageToggle {
  /** The switch cannot be used. */
  disabled: boolean;
  /** Why, or a warning about a Page that is on but cannot read leads. */
  reason: string | null;
}

/**
 * Whether a Page's switch works, and why not. A Page another workspace holds,
 * or one without the Advertise task, cannot be switched on; one that is
 * already on can always be switched off.
 */
export function metaPageToggle(page: MetaLeadAdsPage): MetaPageToggle {
  if (page.subscribed) {
    return {
      disabled: false,
      reason: page.canReadLeads
        ? null
        : "You no longer have the Advertise task on this Page, so its leads can't be read.",
    };
  }
  if (page.heldByAnotherWorkspace) {
    return {
      disabled: true,
      reason:
        "Another OnchainSuite workspace receives this Page's leads. A Page sends leads to one workspace only.",
    };
  }
  if (!page.canReadLeads) {
    return {
      disabled: true,
      reason:
        "Needs the Advertise task on this Page. A Page admin can give it to you in Meta Business Suite.",
    };
  }
  return { disabled: false, reason: null };
}

/** A warning about a Page that is on here, from the live check: null when
 *  Meta confirmed it. */
export function metaSubscriptionNote(
  state: MetaPageSubscriptionState
): string | null {
  if (state === "unknown")
    return "Couldn't check with Meta just now whether this Page is still sending leads.";
  if (state === "missing")
    return "Meta isn't sending this Page's leads any more. Switch it off and on again to repair it.";
  return null;
}

/** Leads kept back for a Page until it can read them again: null when none. */
export function parkedLeadsNote(n: number): string | null {
  if (n <= 0) return null;
  return n === 1
    ? "1 lead waiting, it'll arrive after you reconnect or re-subscribe."
    : `${n.toLocaleString()} leads waiting, they'll arrive after you reconnect or re-subscribe.`;
}

/** The form's own wording makes every lead an opt-in: only then is the
 *  "every lead is opted in" switch on. Null is the default, `checkbox`. */
export const countsEveryLead = (mode: LeadConsentMode | null): boolean =>
  mode === "every_submission";

/** A lead form's display name: its own, else Meta's id. */
export const metaFormTitle = (f: Pick<MetaLeadAdsForm, "formId" | "name">) =>
  f.name ?? `Form ${f.formId}`;

/** A form status worth pointing out (anything but ACTIVE), in plain words. */
export function metaFormStatusLabel(status: string | null): string | null {
  if (!status || status === "ACTIVE") return null;
  const lower = status.toLowerCase().replace(/_/g, " ");
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}
