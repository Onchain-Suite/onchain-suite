import { describe, expect, it } from "vitest";

import {
  channelMixKey,
  comparisonRows,
  findPrevSameMix,
  mergeListRow,
  rateDelta,
  resolveChannels,
  resolveRates,
  rowRates,
} from "./campaign-detail-metrics";
import type { CampaignAnalytics } from "@/campaigns/campaigns.service";
import type { Campaign } from "@/campaigns/types/campaign";

const make = (over: Partial<Campaign>): Campaign =>
  ({
    id: "c",
    name: "C",
    type: "email-blast",
    status: "sent",
    subject: "",
    audience: [],
    ...over,
  }) as Campaign;

describe("channelMixKey", () => {
  it("defaults to email and is order-insensitive", () => {
    expect(channelMixKey(null)).toBe("email");
    expect(
      channelMixKey(make({ channelsUsed: ["push", "email", "push"] }))
    ).toBe("email+push");
  });
});

describe("rowRates", () => {
  it("prefers delivered, then audience, then legacy", () => {
    expect(
      rowRates(
        make({ openRateOfDelivered: 5, openRateOfAudience: 4, openRate: 3 })
      ).open
    ).toBe(5);
    expect(rowRates(make({ clickRate: 2 })).click).toBe(2);
    expect(rowRates(make({})).open).toBeUndefined();
  });
});

describe("rateDelta", () => {
  it("is undefined when either side is unknown, never 0", () => {
    expect(rateDelta(undefined, 3)).toBeUndefined();
    expect(rateDelta(3, undefined)).toBeUndefined();
    expect(rateDelta(5, 3)).toBe(2);
  });
});

describe("mergeListRow", () => {
  it("fills missing fields from the list row", () => {
    const merged = mergeListRow(
      make({ recipients: undefined }),
      make({ recipients: 10, clicks: 2 })
    );
    expect(merged?.recipients).toBe(10);
    expect(merged?.clicks).toBe(2);
  });

  it("keeps detail values and handles missing sides", () => {
    expect(
      mergeListRow(make({ recipients: 1 }), make({ recipients: 10 }))
        ?.recipients
    ).toBe(1);
    const only = make({});
    expect(mergeListRow(undefined, only)).toBe(only);
    expect(mergeListRow(only, undefined)).toBe(only);
  });
});

describe("resolveRates", () => {
  it("returns unknown for no campaign", () => {
    expect(resolveRates(undefined, undefined)).toEqual({
      open: undefined,
      click: undefined,
    });
  });

  it("falls back to the row rates", () => {
    expect(
      resolveRates(
        make({ openRateOfDelivered: 7, clickRateOfDelivered: 1 }),
        undefined
      )
    ).toEqual({ open: 7, click: 1 });
  });
});

describe("findPrevSameMix / comparisonRows", () => {
  const cur = make({ id: "cur", channelsUsed: ["email"] });
  const a = make({ id: "a", sentAt: new Date(2026, 0, 1) });
  const b = make({ id: "b", sentAt: new Date(2026, 0, 5) });
  const push = make({
    id: "p",
    channelsUsed: ["push"],
    sentAt: new Date(2026, 0, 9),
  });
  const draft = make({ id: "d", status: "draft" });

  it("picks the newest other sent campaign with the same mix", () => {
    expect(findPrevSameMix(cur, [a, b, push, draft, cur])?.id).toBe("b");
    expect(findPrevSameMix(undefined, [a])).toBeUndefined();
  });

  it("lists current first then up to four newest others", () => {
    const many = Array.from({ length: 6 }, (_, i) =>
      make({ id: `m${i}`, sentAt: new Date(2026, 0, i + 1) })
    );
    const rows = comparisonRows(cur, [...many, push, draft]);
    expect(rows.map((r) => r.id)).toEqual(["cur", "p", "m5", "m4", "m3"]);
  });
});

describe("resolveChannels", () => {
  it("trusts what was sent over the label", () => {
    const analytics = { email: { sent: 5 } } as unknown as CampaignAnalytics;
    expect(
      resolveChannels(make({ channelsUsed: ["push"] }), analytics)
    ).toEqual({
      email: true,
      inapp: false,
    });
  });

  it("falls back to channelsUsed, then to email", () => {
    expect(
      resolveChannels(make({ channelsUsed: ["email", "push"] }), undefined)
    ).toEqual({ email: true, inapp: true });
    expect(resolveChannels(undefined, undefined)).toEqual({
      email: true,
      inapp: false,
    });
  });
});
