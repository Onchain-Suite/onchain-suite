import { describe, expect, it } from "vitest";

import {
  asCampaignType,
  asSendOption,
  buildHydrationValues,
  hydrationFlags,
  type HydrationResults,
} from "./campaign-hydration";

const ok = (value: unknown): PromiseSettledResult<unknown> => ({
  status: "fulfilled",
  value,
});
const failed: PromiseSettledResult<unknown> = {
  status: "rejected",
  reason: new Error("x"),
};

const results = (over: Partial<HydrationResults> = {}): HydrationResults => ({
  campaign: ok({}),
  content: ok({}),
  audience: ok({}),
  tracking: ok({}),
  schedule: ok({}),
  ...over,
});

describe("asCampaignType / asSendOption", () => {
  it("accepts known values only", () => {
    expect(asCampaignType("newsletter")).toBe("newsletter");
    expect(asCampaignType("nope")).toBeUndefined();
    expect(asCampaignType(3)).toBeUndefined();
    expect(asSendOption("schedule")).toBe("schedule");
    expect(asSendOption("later")).toBeUndefined();
  });
});

describe("buildHydrationValues", () => {
  it("restores the campaign and email content, including the sender link", () => {
    const out = buildHydrationValues(
      results({
        campaign: ok({ name: "Launch", type: "promotional", templateId: "t" }),
        content: ok({
          subject: null,
          senderName: "Ada",
          senderIdentityId: "id1",
          replyToEmail: "r@x.com",
        }),
      }),
      "UTC"
    );
    expect(out).toMatchObject({
      campaignName: "Launch",
      campaignType: "promotional",
      selectedTemplate: "t",
      emailSubject: "",
      senderName: "Ada",
      senderIdentityId: "id1",
      replyToEmail: "r@x.com",
      useReplyTo: true,
    });
  });

  it("flips the channel for saved channel content (in-app, then sms wins)", () => {
    const inapp = buildHydrationValues(
      results({
        campaign: ok({
          channelsContent: { inapp: { title: "T", placement: "banner" } },
        }),
      }),
      "UTC"
    );
    expect(inapp).toMatchObject({
      channel: "in-app-push",
      emailSubject: "T",
      pushPlacement: "banner",
    });

    const sms = buildHydrationValues(
      results({
        campaign: ok({
          channelsContent: { inapp: { title: "T" }, sms: { body: "hello" } },
        }),
      }),
      "UTC"
    );
    expect(sms.channel).toBe("sms");
    expect(sms.smsBody).toBe("hello");
  });

  it("falls back to the content endpoint's push mirror", () => {
    const out = buildHydrationValues(
      results({ content: ok({ push: { body: "B" } }) }),
      "UTC"
    );
    expect(out.channel).toBe("in-app-push");
    expect(out.pushBody).toBe("B");
  });

  it("merges profile and segment ids, or restores the everyone sentinel", () => {
    const ids = buildHydrationValues(
      results({
        audience: ok({
          profileIds: ["p1"],
          listIds: ["p1", "l1"],
          segmentIds: ["s1"],
        }),
      }),
      "UTC"
    );
    expect(ids.selectedAudiences).toEqual(["p1", "l1", "s1"]);

    const all = buildHydrationValues(
      results({ audience: ok({ all: true, profileIds: ["p1"] }) }),
      "UTC"
    );
    expect(all.selectedAudiences).toHaveLength(1);
    expect(all.selectedAudiences).not.toContain("p1");
  });

  it("converts the saved schedule into the zone's wall time", () => {
    const out = buildHydrationValues(
      results({
        schedule: ok({
          sendOption: "schedule",
          scheduleDate: "2026-12-05T15:30:00.000Z",
        }),
      }),
      "UTC"
    );
    expect(out.sendOption).toBe("schedule");
    expect(out.timezone).toBe("UTC");
    expect(out.scheduleTime).toBe("15:30");
    expect(out.scheduleDate?.getFullYear()).toBe(2026);
    expect(out.scheduleDate?.getMonth()).toBe(11);
    expect(out.scheduleDate?.getDate()).toBe(5);
  });

  it("returns nothing for rejected loads", () => {
    const out = buildHydrationValues(
      results({
        campaign: failed,
        content: failed,
        audience: failed,
        tracking: failed,
        schedule: failed,
      }),
      "UTC"
    );
    expect(out).toEqual({});
  });
});

describe("hydrationFlags", () => {
  it("requires audience and tracking, and content, to have succeeded", () => {
    expect(hydrationFlags(results())).toEqual({
      audienceOk: true,
      contentOk: true,
    });
    expect(
      hydrationFlags(results({ tracking: failed, content: failed }))
    ).toEqual({
      audienceOk: false,
      contentOk: false,
    });
  });
});
