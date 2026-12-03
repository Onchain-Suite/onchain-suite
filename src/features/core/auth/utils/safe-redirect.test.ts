import { describe, expect, it } from "vitest";

import { safeRedirectPath } from "./safe-redirect";

describe("safeRedirectPath", () => {
  it.each([
    ["/dashboard", "/dashboard"],
    ["/invites/accept?token=abc", "/invites/accept?token=abc"],
    ["/campaigns/12#stats", "/campaigns/12#stats"],
    ["  /dashboard  ", "/dashboard"],
  ])("keeps the app path %j", (raw, expected) => {
    expect(safeRedirectPath(raw)).toBe(expected);
  });

  it.each([
    null,
    undefined,
    "",
    "dashboard",
    "https://evil.com",
    "//evil.com",
    // Browsers treat "\" as "/", so these navigate off-site.
    "/\\evil.com",
    "/\\/evil.com",
    // Tabs and newlines are dropped by URL parsers, leaving "//evil.com".
    "/\t/evil.com",
    "/\n/evil.com",
    ["javascript", "alert(1)"].join(":"),
  ])("rejects %j", (raw) => {
    expect(safeRedirectPath(raw)).toBeNull();
  });
});
