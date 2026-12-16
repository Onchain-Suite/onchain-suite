import { describe, expect, it } from "vitest";

import {
  APPS_RETURN_TO,
  oauthErrorMessage,
  oauthReturnMessage,
  oauthReturnPath,
  safeReturnTo,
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

  it("tells a Meta connect that the lead permissions were declined", () => {
    expect(
      oauthReturnMessage({
        error: "verify_failed",
        connector: "meta_lead_ads",
        label: () => "Meta Lead Ads",
      })?.message
    ).toMatch(/leave every permission switched on/);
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

describe("APPS_RETURN_TO", () => {
  it("brings an app's consent back to Sources, a path the backend accepts", () => {
    expect(APPS_RETURN_TO).toBe("/integrations?tab=sources");
    expect(safeReturnTo(APPS_RETURN_TO)).toBe(APPS_RETURN_TO);
  });
});

describe("safeReturnTo", () => {
  it("keeps clean paths under /integrations and /campaigns", () => {
    expect(safeReturnTo("/integrations?tab=apps")).toBe(
      "/integrations?tab=apps"
    );
    expect(safeReturnTo("/campaigns/c1/edit?step=message")).toBe(
      "/campaigns/c1/edit?step=message"
    );
    expect(safeReturnTo("/campaigns")).toBe("/campaigns");
    expect(safeReturnTo("/automations/a1/builder?node=n2")).toBe(
      "/automations/a1/builder?node=n2"
    );
  });

  it("leaves off what the backend would refuse", () => {
    for (const bad of [
      undefined,
      "",
      "https://evil.example/integrations",
      "//evil.example",
      "/integrationsx",
      "/settings/team",
      "/automations/../settings",
      "/campaigns/../settings",
      "/campaigns/%2F%2Fevil",
      "/campaigns/a%5Cb",
      "/campaigns\\evil",
      "/campaigns/c1#top",
      "/campaigns//c1",
    ]) {
      expect(safeReturnTo(bad)).toBeNull();
    }
  });
});

describe("commerce returns", () => {
  it("explains a Shopify store held by another workspace", () => {
    expect(
      oauthReturnMessage({ error: "SHOPIFY_SHOP_IN_USE", connector: "shopify" })
        ?.message
    ).toMatch(/already connected to another OnchainSuite workspace/);
    expect(
      oauthReturnMessage({ error: "invalid_shop", connector: "shopify" })
        ?.message
    ).toMatch(/different store/);
  });

  it("reads WooCommerce's success=0 as declined, and strips its params", () => {
    expect(
      oauthReturnMessage({
        connected: "woocommerce",
        success: "0",
        label: () => "WooCommerce",
      })
    ).toEqual({
      kind: "error",
      connector: "woocommerce",
      message: "WooCommerce wasn't approved. Nothing was connected.",
    });
    expect(
      withoutOauthParams(
        "tab=sources&connected=woocommerce&success=1&user_id=abc"
      )
    ).toBe("?tab=sources");
  });
});
