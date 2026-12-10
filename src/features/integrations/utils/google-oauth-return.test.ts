import { describe, expect, it } from "vitest";

import {
  readSheetsOauthReturn,
  sheetsOauthReturnTo,
} from "./google-oauth-return";

describe("sheetsOauthReturnTo", () => {
  it("is a relative app path back to the Sources tab with the Sheets dialog", () => {
    const to = sheetsOauthReturnTo("/integrations", "?tab=api");
    expect(to.startsWith("/integrations?")).toBe(true);
    expect(to).not.toMatch(/^\/\//);
    expect(to).not.toMatch(/^[a-z]+:/i);
    const params = new URLSearchParams(to.slice(to.indexOf("?")));
    expect(params.get("tab")).toBe("sources");
    expect(params.get("source")).toBe("googlesheets");
  });

  it("drops the result of an earlier round trip and keeps other params", () => {
    const to = sheetsOauthReturnTo(
      "/integrations",
      "?sheets_oauth=error&reason=access_denied&q=1"
    );
    const params = new URLSearchParams(to.slice(to.indexOf("?")));
    expect(params.get("sheets_oauth")).toBeNull();
    expect(params.get("reason")).toBeNull();
    expect(params.get("q")).toBe("1");
  });

  it("never starts with two slashes, so it cannot name another host", () => {
    expect(sheetsOauthReturnTo("//evil.test/x", "")).toBe(
      "/evil.test/x?tab=sources&source=googlesheets"
    );
    expect(sheetsOauthReturnTo("", "").startsWith("/?")).toBe(true);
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
