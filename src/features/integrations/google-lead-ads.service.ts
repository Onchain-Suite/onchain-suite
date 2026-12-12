"use client";

import { integration, request } from "./connections.service";
import type {
  LeadAdsEndpoint,
  LeadAdsForm,
  LeadAdsFormBody,
} from "./contracts";
import { ConnectionsError } from "./utils/connection-errors";
import {
  toLeadAdsEndpoint,
  toLeadAdsForm,
  toLeadAdsForms,
} from "./utils/lead-ads";

export type * from "./contracts/google-lead-ads";

const TIMEOUT_MS = 15_000;
const endpointUrl = (suffix = "") =>
  integration(`google-lead-ads/endpoint${suffix}`);

const one = (data: unknown): LeadAdsEndpoint => {
  const endpoint = toLeadAdsEndpoint(data);
  if (!endpoint) {
    throw new ConnectionsError(
      "The server did not return the webhook URL.",
      "BAD_RESPONSE",
      200
    );
  }
  return endpoint;
};

/**
 * The Google Ads lead form webhook (docs/backend.md, 2026-12-12): one URL and
 * key per workspace, and where each form's leads go. OWNER/ADMIN only. A route
 * this server lacks throws `NOT_DEPLOYED` ("Not available yet").
 */
export const googleLeadAdsService = {
  /** Null before the workspace has created one. */
  async endpoint(
    signal?: AbortSignal,
    orgId?: string
  ): Promise<LeadAdsEndpoint | null> {
    const data = await request(
      { method: "GET", url: endpointUrl(), signal, timeout: TIMEOUT_MS },
      orgId
    );
    return toLeadAdsEndpoint(data);
  },

  async create(orgId?: string): Promise<LeadAdsEndpoint> {
    const data = await request(
      { method: "POST", url: endpointUrl(), timeout: TIMEOUT_MS },
      orgId
    );
    return one(data);
  },

  /** A new URL and key; the old ones stop working at once. */
  async rotate(orgId?: string): Promise<LeadAdsEndpoint> {
    const data = await request(
      { method: "POST", url: endpointUrl("/rotate"), timeout: TIMEOUT_MS },
      orgId
    );
    return one(data);
  },

  async remove(orgId?: string): Promise<void> {
    await request(
      { method: "DELETE", url: endpointUrl(), timeout: TIMEOUT_MS },
      orgId
    );
  },

  async forms(signal?: AbortSignal, orgId?: string): Promise<LeadAdsForm[]> {
    const data = await request(
      {
        method: "GET",
        url: integration("google-lead-ads/forms"),
        signal,
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return toLeadAdsForms(data);
  },

  async saveForm(
    formId: string,
    body: LeadAdsFormBody,
    orgId?: string
  ): Promise<LeadAdsForm> {
    const data = await request(
      {
        method: "PUT",
        url: integration(`google-lead-ads/forms/${encodeURIComponent(formId)}`),
        data: body,
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    const form = toLeadAdsForm(data);
    if (!form) {
      throw new ConnectionsError(
        "The server did not return the form.",
        "BAD_RESPONSE",
        200
      );
    }
    return form;
  },
};
