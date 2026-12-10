/* Google sign-in for Sheets: where it returns to and what it came back with.
 * Pure: no network, no window. */

/** The catalog source the Sheets dialog belongs to (`?source=`). */
export const SHEETS_SOURCE_PARAM = "googlesheets";

/** Query params the round trip adds, dropped once read. */
export const SHEETS_RETURN_PARAMS = ["sheets_oauth", "reason", "source"];

/**
 * The address Google sends the person back to: this page on the Sources tab,
 * with `source` set so the Sheets dialog opens again. Any result of an
 * earlier round trip is dropped so it is not read twice.
 */
export function sheetsOauthReturnTo(href: string): string {
  const url = new URL(href);
  for (const k of SHEETS_RETURN_PARAMS) url.searchParams.delete(k);
  url.searchParams.set("tab", "sources");
  url.searchParams.set("source", SHEETS_SOURCE_PARAM);
  url.hash = "";
  return url.toString();
}

export type SheetsOauthReturn =
  { kind: "ok"; message: string } | { kind: "error"; message: string };

/** Google's own `error` codes, said plainly; anything else is shown as sent. */
const REASONS: Record<string, string> = {
  access_denied: "Google sign-in was cancelled.",
  invalid_state: "That sign-in link expired. Try again.",
  missing_code: "The approval didn't come back from Google. Try again.",
  insufficient_scope:
    "Google didn't grant access to the files you pick. Try again and allow it.",
};

/** How a return from Google reads, or null when this is not one. */
export function readSheetsOauthReturn(
  params: URLSearchParams
): SheetsOauthReturn | null {
  const outcome = params.get("sheets_oauth");
  if (outcome === "ok") {
    return {
      kind: "ok",
      message: "Signed in with Google. Choose the sheet to import.",
    };
  }
  if (outcome !== "error") return null;
  const reason = (params.get("reason") ?? "").trim();
  return {
    kind: "error",
    message:
      REASONS[reason] ??
      (reason
        ? `Couldn't sign in with Google: ${reason}`
        : "Couldn't sign in with Google. Try again."),
  };
}
