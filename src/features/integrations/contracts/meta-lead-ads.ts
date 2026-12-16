/**
 * Meta Lead Ads (Facebook and Instagram lead forms), per onchain-backend
 * `meta-lead-ads/contracts/meta-lead-ads.contract.ts` and API.md "Meta Lead
 * Ads" (onchain-backend PR 1216, 2026-12-15). Connector id `meta_lead_ads`;
 * settings live under `/organization/integrations/meta-lead-ads`, OWNER/ADMIN
 * only. Types only.
 */

import type { LeadConsentMode, LeadRoutingBody } from "./lead-routing";

/** Whether Meta still sends this Page's leads to our app, checked live
 *  (`GET /{page-id}/subscribed_apps`, 3 s timeout, cached about a minute).
 *  `missing`: it does not, subscribe the Page again. `unknown`: the check
 *  could not be made just now (cached 15 s); never read it as on or off. */
export type MetaPageSubscriptionState = "active" | "missing" | "unknown";

/** One Page this workspace receives leads from. */
export interface MetaLeadAdsSubscribedPage {
  pageId: string;
  name: string | null;
  subscribedAt: string;
  /** Leads stored from this Page, after dedupe. */
  leads: number;
  lastLeadAt: string | null;
  /** The last failure reading a lead with this Page's token (for example the
   *  person lost the Page's Advertise task). Null once a lead reads again. */
  lastError: string | null;
  /** The live check of the Page's subscription. */
  subscription: MetaPageSubscriptionState;
  /** Leads that could not be read yet (refused Page token, lost permission,
   *  or still failing after the last retry), kept by id and replayed when
   *  the Page is subscribed again or Meta is reconnected. Never dropped. */
  parkedLeads: number;
}

/** `GET .../meta-lead-ads/status`, also the answer to (un)subscribing a Page. */
export interface MetaLeadAdsStatus {
  /** META_APP_ID and META_APP_SECRET are set on this deployment. */
  configured: boolean;
  /** A verified Meta connection exists for the workspace. */
  connected: boolean;
  /** The Facebook account that connected; null only without a connection
   *  (it stays filled while `reconnectRequired` is true). */
  account: { userId: string | null; name: string | null } | null;
  /** When the long-lived user token expires (about 60 days after connecting). */
  tokenExpiresAt: string | null;
  /** The user token expired or failed verification. Subscribed Pages KEEP
   *  receiving leads (Page tokens do not expire); listing and subscribing
   *  Pages needs a reconnect. */
  reconnectRequired: boolean;
  pages: MetaLeadAdsSubscribedPage[];
  /** Sum of `pages[].leads`. */
  leads: number;
  lastLeadAt: string | null;
}

/** One Page the connected person manages, from `GET .../meta-lead-ads/pages`
 *  (`/me/accounts`, up to 500). */
export interface MetaLeadAdsPage {
  pageId: string;
  name: string | null;
  /** The person has the Page's Advertise (or Manage) task: leads can be read. */
  canReadLeads: boolean;
  /** This workspace receives the Page's leads. */
  subscribed: boolean;
  /** Another workspace receives them; subscribing here answers 409
   *  `META_PAGE_IN_USE`. A Page delivers to ONE workspace. */
  heldByAnotherWorkspace: boolean;
}

/** `GET .../meta-lead-ads/pages`. */
export interface MetaLeadAdsPageList {
  pages: MetaLeadAdsPage[];
}

/** One lead form: seen in leads, or listed live for a subscribed Page. */
export interface MetaLeadAdsForm {
  /** Meta's numeric form id. */
  formId: string;
  name: string | null;
  pageId: string | null;
  pageName: string | null;
  /** Meta's form status (`ACTIVE`, `ARCHIVED`, ...); null for a form only
   *  seen in leads. */
  status: string | null;
  leads: number;
  lastLeadAt: string | null;
  listId: string | null;
  tags: string[];
  /** Null is the default, `checkbox`. */
  consentMode: LeadConsentMode | null;
}

/** `PUT .../meta-lead-ads/forms/:formId`. `consentMode` absent leaves the
 *  stored mode as it is; null resets it to the default (`checkbox`). */
export interface MetaLeadAdsFormBody extends LeadRoutingBody {
  consentMode?: LeadConsentMode | null;
}

/** `GET .../meta-lead-ads/forms`. */
export interface MetaLeadAdsFormList {
  forms: MetaLeadAdsForm[];
  /** Subscribed Page ids whose live form list Meta would not return (their
   *  forms seen in leads are still listed). */
  pagesUnavailable: string[];
}

/** The `code` on a failed Meta Lead Ads settings call (API.md, 2026-12-15). */
export type MetaLeadAdsErrorCode =
  /** 409: no Meta connection for this workspace. */
  | "META_LEAD_ADS_NOT_CONNECTED"
  /** 409: the user token expired or was rejected; the connection is marked
   *  invalid, and stays so until a reconnect (it no longer degrades to
   *  NOT_CONNECTED). */
  | "META_LEAD_ADS_RECONNECT_REQUIRED"
  /** 502: Meta's Graph API refused or failed. */
  | "META_GRAPH_ERROR"
  /** 409: another workspace holds the Page. */
  | "META_PAGE_IN_USE"
  /** 404: not one of the connected person's Pages. */
  | "META_PAGE_NOT_FOUND"
  /** 422: no Advertise task on the Page. */
  | "META_PAGE_TASK_MISSING"
  /** 400: bad body, unknown list, an id that is not digits, or an unknown
   *  `consentMode`. */
  | "META_LEAD_ADS_INVALID";
