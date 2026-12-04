import { describe, expect, it } from "vitest";

import type { CampaignAnalytics } from "../campaigns.service";
import type { Campaign } from "../types/campaign";
import {
  campaignRates,
  campaignRateWeight,
  campaignUsesEmail,
  settlingTitle,
} from "./rates";

describe("settlingTitle", () => {
  it("explains why there is no rate yet", () => {
    expect(settlingTitle(undefined)).toMatch(
      /0% until about an hour after sending/
    );
    expect(settlingTitle(undefined)).not.toMatch(/Ready at/);
  });

  it("adds the ready time when the backend sends one", () => {
    expect(settlingTitle("2026-11-13T15:38:00.000Z")).toMatch(/Ready at \d/);
  });

  it("ignores a time it cannot read", () => {
    expect(settlingTitle("not a date")).not.toMatch(/Ready at/);
  });
});

describe("rates follow the channel that actually sent", () => {
  // GetOn, Dec 2026: labelled in-app, sent 9,973 emails and no pushes. The
  // header tiles read the empty in-app funnel and showed 0.0% while the row
  // showed 10.4%.
  const mislabelled = {
    id: "c1",
    status: "sent",
    channelsUsed: ["inapp"],
  } as unknown as Campaign;
  const emailOnly = {
    email: {
      sent: 9973,
      delivered: 9940,
      openRateOfDelivered: 10.4,
      clickRateOfDelivered: 1.5,
    },
    inapp: { sent: 0, delivered: 0, viewRate: 0, clickRate: 0 },
  } as unknown as CampaignAnalytics;

  it("reads the email funnel when only email went out", () => {
    expect(campaignUsesEmail(mislabelled, emailOnly)).toBe(true);
    expect(campaignRates(mislabelled, emailOnly)).toEqual({
      open: 10.4,
      click: 1.5,
    });
    expect(campaignRateWeight(mislabelled, emailOnly)).toBe(9940);
  });

  it("falls back to the label before analytics arrive", () => {
    expect(campaignUsesEmail(mislabelled)).toBe(false);
  });

  it("reads the in-app funnel when only pushes went out", () => {
    const labelledEmail = {
      ...mislabelled,
      channelsUsed: ["email"],
    } as Campaign;
    const inappOnly = {
      email: { sent: 0, delivered: 0, openRateOfDelivered: 0 },
      inapp: { sent: 50, delivered: 40, viewRate: 25, clickRate: 5 },
    } as unknown as CampaignAnalytics;
    expect(campaignRates(labelledEmail, inappOnly)).toEqual({
      open: 25,
      click: 5,
    });
  });
});
