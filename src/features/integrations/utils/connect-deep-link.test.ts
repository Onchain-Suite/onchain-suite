import { describe, expect, it } from "vitest";

import { afterConnectDeepLink, readConnectDeepLink } from "./connect-deep-link";

const read = (q: string) => readConnectDeepLink(new URLSearchParams(q));

describe("readConnectDeepLink", () => {
  it("opens an app on Sources, from a new link or an old tab=apps one", () => {
    for (const id of ["slack", "canva", "figma", "google-lead-ads"]) {
      expect(read(`tab=sources&connect=${id}`)).toEqual({
        tab: "sources",
        id,
      });
      expect(read(`tab=apps&connect=${id}`)).toEqual({ tab: "sources", id });
    }
  });

  it("opens every migration the vendor listings link to", () => {
    for (const id of [
      "hubspot",
      "salesforce",
      "intercom",
      "mailchimp",
      "klaviyo",
      "attio",
      "beehiiv",
      "braze",
      "customerio",
      "iterable",
      "emailoctopus",
      "paragraph",
    ]) {
      expect(read(`tab=migrate&connect=${id}`)).toEqual({
        tab: "migrate",
        id,
      });
    }
  });

  it("maps a connector id to its Migrate card", () => {
    expect(read("tab=migrate&connect=kit")).toEqual({
      tab: "migrate",
      id: "convertkit",
    });
  });

  it("infers the tab when it is missing", () => {
    expect(read("connect=slack")).toEqual({ tab: "sources", id: "slack" });
    expect(read("connect=hubspot")).toEqual({ tab: "migrate", id: "hubspot" });
    expect(read("connect=kit")).toEqual({ tab: "migrate", id: "convertkit" });
  });

  it("corrects a tab that does not hold the id", () => {
    expect(read("tab=migrate&connect=figma")).toEqual({
      tab: "sources",
      id: "figma",
    });
    expect(read("tab=apps&connect=klaviyo")).toEqual({
      tab: "migrate",
      id: "klaviyo",
    });
    expect(read("tab=sources&connect=hubspot")).toEqual({
      tab: "migrate",
      id: "hubspot",
    });
  });

  it("reads ids case-insensitively", () => {
    expect(read("connect=%20Slack%20")).toEqual({
      tab: "sources",
      id: "slack",
    });
  });

  it("ignores an unknown or empty id", () => {
    expect(read("connect=myspace")).toBeNull();
    expect(read("connect=")).toBeNull();
    expect(read("tab=apps")).toBeNull();
  });
});

describe("afterConnectDeepLink", () => {
  it("drops connect, sets the tab and keeps everything else", () => {
    expect(
      afterConnectDeepLink("connect=slack&utm_source=slack", {
        tab: "sources",
        id: "slack",
      })
    ).toBe("?utm_source=slack&tab=sources");
    expect(
      afterConnectDeepLink("tab=apps&connect=slack", {
        tab: "sources",
        id: "slack",
      })
    ).toBe("?tab=sources");
    expect(
      afterConnectDeepLink("tab=migrate&connect=kit", {
        tab: "migrate",
        id: "convertkit",
      })
    ).toBe("?tab=migrate");
  });

  it("drops an unknown connect and leaves the tab alone", () => {
    expect(afterConnectDeepLink("tab=apps&connect=nope", null)).toBe(
      "?tab=apps"
    );
    expect(afterConnectDeepLink("connect=nope", null)).toBe("");
  });
});
