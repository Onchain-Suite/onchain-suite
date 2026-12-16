"use client";

import { integration, request } from "./connections.service";
import type {
  LeadFormBody,
  LeadRoutingView,
  WordPressEndpoint,
  WordPressForm,
  WordPressFormsView,
} from "./contracts";
import { ConnectionsError } from "./utils/connection-errors";
import { toLeadRoutingView } from "./utils/lead-routing";
import {
  toWordPressEndpoint,
  toWordPressForm,
  toWordPressForms,
} from "./utils/wordpress";

export type * from "./contracts/wordpress";

const TIMEOUT_MS = 15_000;
const wordpress = (tail: string) => integration(`wordpress${tail}`);

const one = (data: unknown): WordPressEndpoint => {
  const endpoint = toWordPressEndpoint(data);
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
 * WordPress forms (onchain-backend PR 1217, API.md "WordPress forms"): one
 * URL and key per workspace that form plugins post to, and where each
 * form's submissions go. OWNER/ADMIN only. A route this server lacks throws
 * `NOT_DEPLOYED`.
 */
export const wordpressService = {
  /** Null before the workspace has created one. */
  async endpoint(
    signal?: AbortSignal,
    orgId?: string
  ): Promise<WordPressEndpoint | null> {
    const data = await request(
      {
        method: "GET",
        url: wordpress("/endpoint"),
        signal,
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return toWordPressEndpoint(data);
  },

  /** Creates the URL and key, or returns the existing ones. */
  async create(orgId?: string): Promise<WordPressEndpoint> {
    const data = await request(
      { method: "POST", url: wordpress("/endpoint"), timeout: TIMEOUT_MS },
      orgId
    );
    return one(data);
  },

  /** A new URL and key; the old ones stop working at once. */
  async rotate(orgId?: string): Promise<WordPressEndpoint> {
    const data = await request(
      {
        method: "POST",
        url: wordpress("/endpoint/rotate"),
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return one(data);
  },

  /** Deletes the URL and key. Form settings are kept. */
  async remove(orgId?: string): Promise<void> {
    await request(
      { method: "DELETE", url: wordpress("/endpoint"), timeout: TIMEOUT_MS },
      orgId
    );
  },

  async forms(
    signal?: AbortSignal,
    orgId?: string
  ): Promise<WordPressFormsView> {
    const data = await request(
      { method: "GET", url: wordpress("/forms"), signal, timeout: TIMEOUT_MS },
      orgId
    );
    return toWordPressForms(data);
  },

  /** The list, tags and consent mode every form gets. */
  async saveDefault(
    body: LeadFormBody,
    orgId?: string
  ): Promise<LeadRoutingView> {
    const data = await request(
      {
        method: "PUT",
        url: wordpress("/routing"),
        data: body,
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return toLeadRoutingView(data);
  },

  /** One form's rule, added to the default. Works before its first
   *  submission, by the key a test shows. */
  async saveForm(
    formKey: string,
    body: LeadFormBody,
    orgId?: string
  ): Promise<WordPressForm> {
    const data = await request(
      {
        method: "PUT",
        url: wordpress(`/forms/${encodeURIComponent(formKey)}`),
        data: body,
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    const form = toWordPressForm(data);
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
