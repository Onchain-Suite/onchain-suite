/*
 * Google Sheets integration contracts. Types only (CLAUDE.md Section 15.2).
 */

/**
 * `GET /organization/integrations/google-sheets/config` (backend #1148,
 * 2026-12-09). The service account is not a secret: it is the identity Google
 * shows the sheet's owner when they share with it.
 */
export interface GoogleSheetsConfig {
  /** False when this deployment has no service account set up. */
  configured: boolean;
  /** Share the sheet with this address as Viewer. Null when not configured. */
  serviceAccountEmail: string | null;
}

/**
 * How a Sheets connection reads its sheet (2026-12-10). `oauth` reads as the
 * Google account someone signed in with and picked the sheet through; the
 * `service-account` default reads as our account, which the sheet must be
 * shared with.
 */
export type GoogleSheetsAuth = "oauth" | "service-account";

/** `PUT /organization/connections/googlesheets` body. */
export interface GoogleSheetsConnectionBody {
  /** Left out by the share-with-email form; the server reads that as
   *  `service-account`. */
  auth?: GoogleSheetsAuth;
  spreadsheetId: string;
  /** The tab to read; blank reads the first one. */
  sheetName?: string;
  range?: string;
}

/** `GET /organization/integrations/google-sheets/oauth/status`. */
export interface GoogleSheetsOauthStatus {
  /** False when this server has no Google OAuth client set up. A 404 (route
   *  not deployed yet) reads the same. */
  available: boolean;
  /** A Google account is signed in for this workspace. */
  connected: boolean;
  /** That account's address, for "Signed in as". Null when not connected. */
  email: string | null;
}

/** `POST /organization/integrations/google-sheets/oauth/start` body. */
export interface GoogleSheetsOauthStartBody {
  /** Where Google sends the person back, with `sheets_oauth=ok` or
   *  `sheets_oauth=error&reason=…` added. A relative app path only (one
   *  leading `/`, no scheme, no `//`): the server prefixes its own app URL,
   *  so it cannot be turned into an open redirect. */
  returnTo: string;
}

/** `POST …/google-sheets/oauth/start` answer: Google's consent screen. */
export interface GoogleSheetsOauthStart {
  url: string;
}

/**
 * `GET /organization/integrations/google-sheets/oauth/picker-token`. 409 when
 * no Google account is signed in. Everything here is meant for the browser:
 * the Picker needs it to open.
 */
export interface GoogleSheetsPickerToken {
  /** A short-lived drive.file token for the signed-in account. */
  accessToken: string;
  /** ISO time the token stops working. */
  expiresAt: string | null;
  /** The browser API key the Picker is loaded with. */
  apiKey: string;
  /** The Google Cloud project number; picking a file grants this app access. */
  appId: string;
}
