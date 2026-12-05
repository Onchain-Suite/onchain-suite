import { describe, expect, it } from "vitest";

import { readPushInto, toPushContent } from "./push-content";
import type { CampaignFormData } from "@/campaigns/validations";

describe("readPushInto", () => {
  it("copies valid fields and ignores invalid enums, colors and types", () => {
    const into: Partial<CampaignFormData> = {};
    readPushInto(
      {
        title: "Hi",
        body: "Body",
        placement: "banner",
        trigger: "nope",
        accent: "#abcdef",
        dismissible: false,
        expiresDays: 7,
        maxPerSession: "2",
      },
      into
    );
    expect(into).toEqual({
      emailSubject: "Hi",
      pushBody: "Body",
      pushPlacement: "banner",
      pushAccent: "#abcdef",
      pushDismissible: false,
      pushExpiresDays: "7",
    });
  });

  it("rejects a malformed accent", () => {
    const into: Partial<CampaignFormData> = {};
    readPushInto({ accent: "red" }, into);
    expect(into.pushAccent).toBeUndefined();
  });
});

describe("toPushContent", () => {
  const base = {
    emailSubject: " Title ",
    pushBody: " Body ",
    pushCtaLabel: "Go",
    pushCtaUrl: "",
    pushPlacement: "modal",
    pushTrigger: "manual",
    pushFrequency: "every-time",
    pushDelivery: "only-now",
    pushDismissible: true,
    pushAccent: "bad",
    pushExpiresDays: "30",
    pushMaxPerSession: "9",
  } as Partial<CampaignFormData> as CampaignFormData;

  it("trims, defaults the accent and clamps numeric fields", () => {
    const out = toPushContent(base);
    expect(out.title).toBe("Title");
    expect(out.body).toBe("Body");
    expect(out.accent).toBe("#4f46e5");
    expect(out.expiresDays).toBe(30);
    expect(out.maxPerSession).toBe(1);
  });

  it("sends the CTA only as a complete pair", () => {
    expect(toPushContent(base)).not.toHaveProperty("ctaLabel");
    const out = toPushContent({ ...base, pushCtaUrl: "https://x.test" });
    expect(out).toMatchObject({ ctaLabel: "Go", ctaUrl: "https://x.test" });
  });
});
