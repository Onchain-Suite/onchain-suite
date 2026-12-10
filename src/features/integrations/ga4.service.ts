"use client";

import { isJsonObject } from "@/lib/utils";

import { integration, request } from "./connections.service";
import type { Ga4ServiceAccount } from "./contracts";
import { ConnectionsError } from "./utils/connection-errors";

export type { Ga4ServiceAccount } from "./contracts/ga4";

const READ_TIMEOUT_MS = 15_000;

const str = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v.trim() : null;

/** What a server without workspace accounts answers: the key-file form. */
export const GA4_ACCOUNT_UNAVAILABLE: Ga4ServiceAccount = {
  available: false,
  email: null,
  reason: null,
};

/** Parse the read; available only with an email to show. */
export function toGa4ServiceAccount(raw: unknown): Ga4ServiceAccount {
  const o = isJsonObject(raw) ? raw : {};
  const email = str(o.email);
  const reason = str(o.reason);
  if (o.available !== true || !email) {
    return { ...GA4_ACCOUNT_UNAVAILABLE, reason };
  }
  return { available: true, email, reason: null };
}

export const ga4Service = {
  /** The workspace's own service account, created on first read. A server
   *  without the route reads as unavailable. */
  async serviceAccount(orgId?: string): Promise<Ga4ServiceAccount> {
    try {
      const data = await request(
        {
          method: "GET",
          url: integration("ga4/service-account"),
          timeout: READ_TIMEOUT_MS,
        },
        orgId
      );
      return toGa4ServiceAccount(data);
    } catch (e) {
      if (e instanceof ConnectionsError && e.status === 404) {
        return GA4_ACCOUNT_UNAVAILABLE;
      }
      throw e;
    }
  },
};
