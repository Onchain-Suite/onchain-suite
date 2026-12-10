"use client";

import { isJsonObject } from "@/lib/utils";

import { integration, request } from "./connections.service";
import type {
  GoogleSheetsConfig,
  GoogleSheetsOauthStart,
  GoogleSheetsOauthStatus,
  GoogleSheetsPickerToken,
} from "./contracts";
import { ConnectionsError } from "./utils/connection-errors";

export type {
  GoogleSheetsConfig,
  GoogleSheetsOauthStatus,
  GoogleSheetsPickerToken,
} from "./contracts/google-sheets";

/** Short reads: they gate a button, so they must not hang the dialog. */
const READ_TIMEOUT_MS = 15_000;

const str = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v.trim() : null;

/** Parse the config read; anything unexpected reads as not configured. */
export function toGoogleSheetsConfig(raw: unknown): GoogleSheetsConfig {
  const o = isJsonObject(raw) ? raw : {};
  const email = str(o.serviceAccountEmail);
  return {
    configured: o.configured === true && email !== null,
    serviceAccountEmail: email,
  };
}

/** What a server without Google sign-in answers: the share flow only. */
export const SHEETS_OAUTH_UNAVAILABLE: GoogleSheetsOauthStatus = {
  available: false,
  connected: false,
  email: null,
};

/** Parse the OAuth status; anything unexpected reads as unavailable. */
export function toGoogleSheetsOauthStatus(
  raw: unknown
): GoogleSheetsOauthStatus {
  const o = isJsonObject(raw) ? raw : {};
  if (o.available !== true) return SHEETS_OAUTH_UNAVAILABLE;
  const connected = o.connected === true;
  return {
    available: true,
    connected,
    email: connected ? str(o.email) : null,
  };
}

/** Parse the Picker token; a body missing any key the Picker needs throws. */
export function toGoogleSheetsPickerToken(
  raw: unknown
): GoogleSheetsPickerToken {
  const o = isJsonObject(raw) ? raw : {};
  const accessToken = str(o.accessToken);
  const apiKey = str(o.apiKey);
  const appId = typeof o.appId === "number" ? String(o.appId) : str(o.appId);
  if (!accessToken || !apiKey || !appId) {
    throw new ConnectionsError(
      "The server did not return what Google's file picker needs.",
      "BAD_RESPONSE",
      200
    );
  }
  const expiresAt =
    typeof o.expiresAt === "number"
      ? new Date(o.expiresAt).toISOString()
      : str(o.expiresAt);
  return { accessToken, expiresAt, apiKey, appId };
}

/** A 404 means this server does not have the route yet. */
const isNotFound = (e: unknown) =>
  e instanceof ConnectionsError && e.status === 404;

export const googleSheetsService = {
  /** Which service account a sheet must be shared with before importing. */
  async config(orgId?: string): Promise<GoogleSheetsConfig> {
    const data = await request(
      { method: "GET", url: integration("google-sheets/config") },
      orgId
    );
    return toGoogleSheetsConfig(data);
  },

  /** Whether "Choose a sheet with Google" is offered, and who is signed in.
   *  A server without the route reads as unavailable. */
  async oauthStatus(orgId?: string): Promise<GoogleSheetsOauthStatus> {
    try {
      const data = await request(
        {
          method: "GET",
          url: integration("google-sheets/oauth/status"),
          timeout: READ_TIMEOUT_MS,
        },
        orgId
      );
      return toGoogleSheetsOauthStatus(data);
    } catch (e) {
      if (isNotFound(e)) return SHEETS_OAUTH_UNAVAILABLE;
      throw e;
    }
  },

  /** Google's consent screen, which comes back to `returnTo`. */
  async startOauth(returnTo: string, orgId?: string): Promise<string> {
    const data = await request(
      {
        method: "POST",
        url: integration("google-sheets/oauth/start"),
        data: { returnTo },
        timeout: READ_TIMEOUT_MS,
      },
      orgId
    );
    const url = isJsonObject(data)
      ? str((data as Partial<GoogleSheetsOauthStart>).url)
      : null;
    if (!url) {
      throw new ConnectionsError(
        "The server did not return Google's sign-in link.",
        "BAD_RESPONSE",
        200
      );
    }
    return url;
  },

  /** What the Picker opens with. 409 when no Google account is signed in. */
  async pickerToken(orgId?: string): Promise<GoogleSheetsPickerToken> {
    const data = await request(
      {
        method: "GET",
        url: integration("google-sheets/oauth/picker-token"),
        timeout: READ_TIMEOUT_MS,
      },
      orgId
    );
    return toGoogleSheetsPickerToken(data);
  },

  /** Sign the workspace's Google account out. Saved sheets stay saved. */
  async disconnect(orgId?: string): Promise<void> {
    await request(
      { method: "DELETE", url: integration("google-sheets/oauth") },
      orgId
    );
  },
};
