import { describe, expect, it } from "vitest";

import {
  oauthErrorMessage,
  oauthReturnMessage,
  oauthReturnPath,
  withoutOauthParams,
} from "./oauth-return";

const label = (id: string) =>
  ({ hubspot: "HubSpot", salesforce: "Salesforce" })[id] ?? id;

describe("oauthReturnMessage", () => {
  it("names the connected tool and says which to reopen", () => {
    expect(oauthReturnMessage({ connected: "hubspot", label })).toEqual({
      kind: "success",
      connector: "hubspot",
      message: "HubSpot connected",
    });
  });

  it("carries the failed tool so its dialog can reopen", () => {
    expect(
      oauthReturnMessage({
        error: "connect_failed",
        connector: "salesforce",
        label,
      })
    ).toEqual({
      kind: "error",
      connector: "salesforce",
      message:
        "Salesforce didn't accept the connection. Try again, or ask your Salesforce admin.",
    });
  });

  it("still explains an error that came back without a connector", () => {
    expect(oauthReturnMessage({ error: "access_denied", label })).toEqual({
      kind: "error",
      connector: null,
      message: "You cancelled the sign-in. Nothing was connected.",
    });
  });

  it("is silent without either param", () => {
    expect(oauthReturnMessage({})).toBeNull();
    expect(oauthReturnMessage({ connected: "", error: "  " })).toBeNull();
  });
});

describe("oauthErrorMessage", () => {
  it.each([
    ["access_denied", "You cancelled on HubSpot. Nothing was connected."],
    [
      "not_configured",
      "Connecting HubSpot isn't ready on our side yet. Nothing was connected.",
    ],
    [
      "connect_failed",
      "HubSpot didn't accept the connection. Try again, or ask your HubSpot admin.",
    ],
    [
      "verify_failed",
      "We connected to HubSpot but couldn't read your contacts. Check the connecting user has access to contacts, then try again.",
    ],
    [
      "provider_error",
      "Couldn't connect HubSpot. Try again, or ask your HubSpot admin.",
    ],
    ["invalid_state", "The sign-in link expired. Start again."],
    ["missing_code", "The sign-in link expired. Start again."],
  ])("%s", (code, message) => {
    expect(oauthErrorMessage(code, "HubSpot")).toBe(message);
  });

  it("never shows a provider's raw error string", () => {
    const message = oauthErrorMessage("server_error_xyz", "HubSpot");
    expect(message).toBe(
      "Couldn't connect HubSpot. Try again, or ask your HubSpot admin."
    );
    expect(message).not.toContain("server_error_xyz");
    expect(oauthErrorMessage("server_error_xyz", null)).toBe(
      "Couldn't connect. Try again."
    );
  });
});

describe("oauthReturnPath", () => {
  it("keeps the page and its own params", () => {
    expect(
      oauthReturnPath("/campaigns/editor", "?campaign=c1&returnTo=%2Fcampaigns")
    ).toBe("/campaigns/editor?campaign=c1&returnTo=%2Fcampaigns");
  });

  it("drops callback params from an earlier round trip", () => {
    expect(
      oauthReturnPath(
        "/campaigns/editor",
        "?campaign=c1&connected=canva&error=x&connector=canva"
      )
    ).toBe("/campaigns/editor?campaign=c1");
    expect(withoutOauthParams("?connected=figma")).toBe("");
  });
});
