import { describe, expect, it } from "vitest";

import { oauthAvailability, toOauthStatus } from "./oauth-status";

describe("toOauthStatus", () => {
  it("keeps the providers this app knows", () => {
    expect(
      toOauthStatus({
        providers: [
          {
            connector: "hubspot",
            available: true,
            redirectUri: "https://x/cb",
          },
          { connector: "salesforce", available: false },
          { connector: "pipedrive", available: true, redirectUri: "" },
          "junk",
        ],
      })
    ).toEqual({
      providers: [
        { connector: "hubspot", available: true, redirectUri: "https://x/cb" },
        { connector: "salesforce", available: false, redirectUri: "" },
      ],
    });
  });

  it("keeps the providers that gained OAuth with a key fallback", () => {
    expect(
      toOauthStatus({
        providers: [{ connector: "mailchimp", available: true }],
      }).providers.map((p) => p.connector)
    ).toEqual(["mailchimp"]);
  });

  it("reads a malformed body as no providers", () => {
    expect(toOauthStatus(null)).toEqual({ providers: [] });
    expect(toOauthStatus({ providers: "nope" })).toEqual({ providers: [] });
  });

  it("only counts an explicit true as available", () => {
    expect(
      toOauthStatus({
        providers: [{ connector: "intercom", available: "yes" }],
      }).providers[0]?.available
    ).toBe(false);
  });
});

describe("oauthAvailability", () => {
  const status = toOauthStatus({
    providers: [
      { connector: "hubspot", available: true, redirectUri: "" },
      { connector: "salesforce", available: false, redirectUri: "" },
    ],
  });

  it("answers from the provider's entry", () => {
    expect(oauthAvailability(status, "hubspot")).toBe("available");
    expect(oauthAvailability(status, "salesforce")).toBe("unavailable");
  });

  it("is unknown without a status or an entry, so nothing is blocked", () => {
    expect(oauthAvailability(status, "intercom")).toBe("unknown");
    expect(oauthAvailability(null, "hubspot")).toBe("unknown");
    expect(oauthAvailability(undefined, "hubspot")).toBe("unknown");
  });
});
