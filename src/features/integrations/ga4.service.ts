"use client";

import { isJsonObject } from "@/lib/utils";

import { integration, request } from "./connections.service";
import type { Ga4ServiceAccount } from "./contracts";
import { ConnectionsError } from "./utils/connection-errors";

export type { Ga4ServiceAccount } from "./contracts/ga4";

const READ_TIMEOUT_MS = 15_000;
/** Creating calls Google (create, maybe read and a short race wait). */
const PROVISION_TIMEOUT_MS = 45_000;

const str = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v.trim() : null;

/** What a server without workspace accounts answers: the key-file form. */
export const GA4_ACCOUNT_UNAVAILABLE: Ga4ServiceAccount = {
  available: false,
  provisioned: false,
  email: null,
  reason: null,
};

/** A server that can give the workspace an account, which has none yet. */
export const GA4_ACCOUNT_NOT_PROVISIONED: Ga4ServiceAccount = {
  available: true,
  provisioned: false,
  email: null,
  reason: null,
};

/**
 * Parse the read. Available with an email: show it. Available, no email and
 * `provisioned: false`: offer to create it. Anything else (including an old
 * server that answers no `provisioned` and no email) is the key-file form.
 */
export function toGa4ServiceAccount(raw: unknown): Ga4ServiceAccount {
  const o = isJsonObject(raw) ? raw : {};
  const email = str(o.email);
  if (o.available === true && email) {
    return { available: true, provisioned: true, email, reason: null };
  }
  if (o.available === true && o.provisioned === false) {
    return GA4_ACCOUNT_NOT_PROVISIONED;
  }
  return { ...GA4_ACCOUNT_UNAVAILABLE, reason: str(o.reason) };
}

/** A function, not a constant: computing it at import breaks tests that mock
 *  connections.service without `integration`. */
const serviceAccountUrl = () => integration("ga4/service-account");

const isNotFound = (e: unknown) =>
  e instanceof ConnectionsError && e.status === 404;

export const ga4Service = {
  /** The workspace's own service account, read only: never creates it. A
   *  server without the route reads as unavailable. */
  async serviceAccount(orgId?: string): Promise<Ga4ServiceAccount> {
    try {
      const data = await request(
        { method: "GET", url: serviceAccountUrl(), timeout: READ_TIMEOUT_MS },
        orgId
      );
      return toGa4ServiceAccount(data);
    } catch (e) {
      if (isNotFound(e)) return GA4_ACCOUNT_UNAVAILABLE;
      throw e;
    }
  },

  /** Create the workspace's account if it has none, and answer its email.
   *  A server without the POST (before 2026-12-11) creates it on GET, so a
   *  404 falls back to the read. */
  async provisionServiceAccount(orgId?: string): Promise<Ga4ServiceAccount> {
    try {
      const data = await request(
        {
          method: "POST",
          url: serviceAccountUrl(),
          timeout: PROVISION_TIMEOUT_MS,
        },
        orgId
      );
      return toGa4ServiceAccount(data);
    } catch (e) {
      if (isNotFound(e)) return ga4Service.serviceAccount(orgId);
      throw e;
    }
  },
};
