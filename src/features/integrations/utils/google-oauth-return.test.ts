import { describe, expect, it } from "vitest";

import {
  readSheetsOauthReturn,
  sheetsOauthReturnTo,
} from "./google-oauth-return";

describe("sheetsOauthReturnTo", () => {
  it("returns to the Sources tab with the Sheets dialog asked for", () => {
    const url = new URL(
      sheetsOauthReturnTo("https://app.onchainsuite.com/integrations?tab=api#x")
    );
    expect(url.origin).toBe("https://app.onchainsuite.com");
    expect(url.pathname).toBe("/integrations");
    expect(url.searchParams.get("tab")).toBe("sources");
    expect(url.searchParams.get("source")).toBe("googlesheets");
    expect(url.hash).toBe("");
  });

  it("drops the result of an earlier round trip and keeps other params", () => {
    const url = new URL(
      sheetsOauthReturnTo(
        "http://localhost:3000/integrations?sheets_oauth=error&reason=access_denied&q=1"
      )
    );
    expect(url.searchParams.get("sheets_oauth")).toBeNull();
    expect(url.searchParams.get("reason")).toBeNull();
    expect(url.searchParams.get("q")).toBe("1");
  });
});

describe("readSheetsOauthReturn", () => {
  const read = (q: string) => readSheetsOauthReturn(new URLSearchParams(q));

  it("is null when this is not a return from Google", () => {
    expect(read("tab=sources")).toBeNull();
    expect(read("sheets_oauth=maybe")).toBeNull();
  });

  it("says a sign-in worked", () => {
    expect(read("sheets_oauth=ok")?.kind).toBe("ok");
  });

  it("says Google's known reasons plainly and shows others as sent", () => {
    expect(read("sheets_oauth=error&reason=access_denied")).toEqual({
      kind: "error",
      message: "Google sign-in was cancelled.",
    });
    expect(read("sheets_oauth=error&reason=weird")?.message).toBe(
      "Couldn't sign in with Google: weird"
    );
    expect(read("sheets_oauth=error")?.message).toBe(
      "Couldn't sign in with Google. Try again."
    );
  });
});
