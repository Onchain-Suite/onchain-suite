"use client";

import { integration, request } from "./connections.service";
import type {
  MetaLeadAdsForm,
  MetaLeadAdsFormBody,
  MetaLeadAdsFormList,
  MetaLeadAdsPage,
  MetaLeadAdsStatus,
} from "./contracts";
import { ConnectionsError } from "./utils/connection-errors";
import {
  toMetaForm,
  toMetaForms,
  toMetaLeadAdsStatus,
  toMetaPages,
} from "./utils/meta-lead-ads";

export type * from "./contracts/meta-lead-ads";

const TIMEOUT_MS = 15_000;
/** Listing Pages and forms waits on Meta's Graph API. */
const GRAPH_TIMEOUT_MS = 30_000;
const meta = (tail = "") => integration(`meta-lead-ads${tail}`);

/**
 * Meta Lead Ads settings (onchain-backend PR 1216, API.md "Meta Lead Ads"):
 * the connection's status, the Pages the person manages and which send
 * leads here, and where each lead form's leads go. OWNER/ADMIN only. Errors
 * are `ConnectionsError` with the backend's `META_*` code; a route this server
 * lacks is `NOT_DEPLOYED`. Connecting itself is a browser navigation to
 * `oauthService.authorizeUrl("meta_lead_ads")`.
 */
export const metaLeadAdsService = {
  async status(
    signal?: AbortSignal,
    orgId?: string
  ): Promise<MetaLeadAdsStatus> {
    const data = await request(
      { method: "GET", url: meta("/status"), signal, timeout: TIMEOUT_MS },
      orgId
    );
    return toMetaLeadAdsStatus(data);
  },

  async pages(
    signal?: AbortSignal,
    orgId?: string
  ): Promise<MetaLeadAdsPage[]> {
    const data = await request(
      { method: "GET", url: meta("/pages"), signal, timeout: GRAPH_TIMEOUT_MS },
      orgId
    );
    return toMetaPages(data);
  },

  /** Receive a Page's leads here. Idempotent; answers the new status. */
  async subscribe(pageId: string, orgId?: string): Promise<MetaLeadAdsStatus> {
    const data = await request(
      {
        method: "POST",
        url: meta(`/pages/${encodeURIComponent(pageId)}/subscription`),
        timeout: GRAPH_TIMEOUT_MS,
      },
      orgId
    );
    return toMetaLeadAdsStatus(data);
  },

  /** Stop a Page's leads. A Page this workspace does not hold is a no-op. */
  async unsubscribe(
    pageId: string,
    orgId?: string
  ): Promise<MetaLeadAdsStatus> {
    const data = await request(
      {
        method: "DELETE",
        url: meta(`/pages/${encodeURIComponent(pageId)}/subscription`),
        timeout: GRAPH_TIMEOUT_MS,
      },
      orgId
    );
    return toMetaLeadAdsStatus(data);
  },

  async forms(
    signal?: AbortSignal,
    orgId?: string
  ): Promise<MetaLeadAdsFormList> {
    const data = await request(
      { method: "GET", url: meta("/forms"), signal, timeout: GRAPH_TIMEOUT_MS },
      orgId
    );
    return toMetaForms(data);
  },

  async saveForm(
    formId: string,
    body: MetaLeadAdsFormBody,
    orgId?: string
  ): Promise<MetaLeadAdsForm> {
    const data = await request(
      {
        method: "PUT",
        url: meta(`/forms/${encodeURIComponent(formId)}`),
        data: body,
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    const form = toMetaForm(data);
    if (!form) {
      throw new ConnectionsError(
        "The server did not return the form.",
        "BAD_RESPONSE",
        200
      );
    }
    return form;
  },

  /** Stops every Page and deletes the connection. Form routing is kept for
   *  a reconnect; contacts already here stay. */
  async disconnect(orgId?: string): Promise<void> {
    await request(
      { method: "DELETE", url: meta(), timeout: GRAPH_TIMEOUT_MS },
      orgId
    );
  },
};
