"use client";

import { isJsonObject } from "@/lib/utils";

import { integration, request } from "./connections.service";
import type { GoogleSheetsConfig } from "./contracts";

export type { GoogleSheetsConfig } from "./contracts/google-sheets";

/** Parse the config read; anything unexpected reads as not configured. */
export function toGoogleSheetsConfig(raw: unknown): GoogleSheetsConfig {
  const o = isJsonObject(raw) ? raw : {};
  const email =
    typeof o.serviceAccountEmail === "string" && o.serviceAccountEmail.trim()
      ? o.serviceAccountEmail.trim()
      : null;
  return {
    configured: o.configured === true && email !== null,
    serviceAccountEmail: email,
  };
}

export const googleSheetsService = {
  /** Which service account a sheet must be shared with before importing. */
  async config(orgId?: string): Promise<GoogleSheetsConfig> {
    const data = await request(
      { method: "GET", url: integration("google-sheets/config") },
      orgId
    );
    return toGoogleSheetsConfig(data);
  },
};
