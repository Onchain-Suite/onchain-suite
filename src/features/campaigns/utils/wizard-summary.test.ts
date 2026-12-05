import { describe, expect, it } from "vitest";

import { getChannelFlags } from "./channel-flags";
import {
  buildPushRows,
  buildWizardSummary,
  channelLabel,
  derivePushAppDomain,
  derivePushBrandMark,
  resolveTemplateName,
} from "./wizard-summary";

describe("resolveTemplateName", () => {
  const saved = [{ id: "s1", name: "Welcome" }];
  const library = [{ id: "l1", name: "Digest" }];

  it("prefers saved, then library templates", () => {
    expect(resolveTemplateName("s1", saved, library)).toBe("Welcome");
    expect(resolveTemplateName("l1", saved, library)).toBe("Digest");
    expect(resolveTemplateName("", saved, library)).toBe("");
  });

  it("never prints a raw backend id", () => {
    expect(resolveTemplateName("abcdef0123456789abcd", [], [])).toBe(
      "Selected template"
    );
    expect(resolveTemplateName("My custom", [], [])).toBe("My custom");
  });
});

describe("buildWizardSummary", () => {
  const base = {
    campaignName: "C",
    senderName: " Ada ",
    senderEmail: "a@x.com",
    templateName: "",
    sendOption: "schedule" as const,
  };

  it("joins the email sender and marks missing template", () => {
    const out = buildWizardSummary({
      ...base,
      flags: getChannelFlags("email"),
    });
    expect(out).toMatchObject({
      channel: "Email",
      sender: "Ada · a@x.com",
      template: "-",
      delivery: "Scheduled",
    });
  });

  it("uses channel-specific senders", () => {
    expect(
      buildWizardSummary({ ...base, flags: getChannelFlags("sms") }).sender
    ).toBe("Your SMS number");
    expect(
      buildWizardSummary({ ...base, flags: getChannelFlags("telegram") })
        .channel
    ).toBe("Telegram");
  });
});

describe("buildPushRows", () => {
  it("applies the push defaults", () => {
    const rows = buildPushRows({
      ctaUrl: undefined,
      delivery: "only-now",
      expiresDays: undefined,
      smartSending: false,
    });
    expect(rows.map((r) => r.value)).toEqual([
      "In-app push",
      "-",
      "Immediately",
      "14 days",
      "Off",
    ]);
  });
});

describe("push identity", () => {
  it("derives the domain from the default verified sender", () => {
    expect(
      derivePushAppDomain(
        [{ email: "a@one.io" }, { email: "b@two.io", isDefault: true }],
        null
      )
    ).toBe("two.io");
  });

  it("falls back to the org slug, then a placeholder", () => {
    expect(derivePushAppDomain([], { slug: "Acme Inc" })).toBe("acmeinc.com");
    expect(derivePushAppDomain([], { slug: "acme.org" })).toBe("acme.org");
    expect(derivePushAppDomain([], null)).toBe("your-dapp.com");
  });

  it("builds initials from the first two words", () => {
    expect(derivePushBrandMark("onchain suite labs")).toBe("OS");
    expect(derivePushBrandMark("")).toBe("APP");
  });
});

describe("channelLabel", () => {
  it("names every channel, Email only for email", () => {
    expect(channelLabel(getChannelFlags("whatsapp"))).toBe("WhatsApp");
    expect(channelLabel(getChannelFlags("in-app-push"))).toBe("In-app push");
    expect(channelLabel(getChannelFlags("email"))).toBe("Email");
    expect(channelLabel(getChannelFlags("x"))).toBe("X");
    expect(channelLabel(getChannelFlags("farcaster"))).toBe("Farcaster");
  });
});
