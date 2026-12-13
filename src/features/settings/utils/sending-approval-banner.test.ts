import { describe, expect, it } from "vitest";

import type { SendingApproval } from "../contracts";
import { toSendingApproval } from "../sending-approval.service";
import { pendingDailyCap, showsPendingBanner } from "./sending-approval-banner";

const approval = (over: Record<string, unknown> = {}): SendingApproval =>
  toSendingApproval({
    status: "pending_review",
    requiresApproval: true,
    grandfathered: false,
    limits: { dailyMarketingCap: 500, sentToday: 3 },
    profile: {},
    missing: [],
    review: {},
    ...over,
  });

describe("showsPendingBanner", () => {
  it("shows for a gated workspace awaiting review", () => {
    expect(showsPendingBanner(approval())).toBe(true);
  });

  it.each([undefined, null])("hides while there is no data (%s)", (value) => {
    expect(showsPendingBanner(value)).toBe(false);
  });

  it("hides once approved or rejected", () => {
    expect(showsPendingBanner(approval({ status: "approved" }))).toBe(false);
    expect(showsPendingBanner(approval({ status: "rejected" }))).toBe(false);
  });

  it("hides when the gate does not apply", () => {
    expect(showsPendingBanner(approval({ grandfathered: true }))).toBe(false);
    expect(showsPendingBanner(approval({ requiresApproval: false }))).toBe(
      false
    );
  });
});

describe("pendingDailyCap", () => {
  it("prefers the daily cap, then the pending cap, then 500", () => {
    expect(
      pendingDailyCap(approval({ limits: { dailyMarketingCap: 50 } }))
    ).toBe(50);
    expect(
      pendingDailyCap(approval({ limits: { pendingDailyMarketingCap: 75 } }))
    ).toBe(75);
    expect(pendingDailyCap(approval({ limits: {} }))).toBe(500);
  });

  it("keeps a cap of zero rather than defaulting", () => {
    expect(
      pendingDailyCap(approval({ limits: { dailyMarketingCap: 0 } }))
    ).toBe(0);
  });
});
