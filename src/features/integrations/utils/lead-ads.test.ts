import { describe, expect, it } from "vitest";

import type { LeadAdsEndpoint } from "../contracts";
import { ConnectionsError } from "./connection-errors";
import {
  LEAD_ADS_POLL_MS,
  LEAD_ADS_WAIT_MS,
  leadAdsPollInterval,
  leadAdsSaveMessage,
  leadAdsWaitState,
  maskKey,
  parseTags,
  toLeadAdsEndpoint,
} from "./lead-ads";

const endpoint = (over: Partial<LeadAdsEndpoint> = {}): LeadAdsEndpoint => ({
  url: "https://api.example/hooks/google-lead-ads/tok",
  key: "k_live_abcdef123456",
  createdAt: "2026-12-12T10:00:00Z",
  lastDeliveryAt: null,
  deliveries: 0,
  lastTestAt: null,
  ...over,
});

describe("lead ads polling", () => {
  const start = 1_000_000;

  it("polls every 5s while waiting for test data", () => {
    expect(leadAdsPollInterval(endpoint(), start, start + 10_000)).toBe(
      LEAD_ADS_POLL_MS
    );
  });

  it("stops after two minutes", () => {
    expect(
      leadAdsPollInterval(endpoint(), start, start + LEAD_ADS_WAIT_MS)
    ).toBe(false);
  });

  it("stops as soon as Google's test data arrives", () => {
    const tested = endpoint({ lastTestAt: "2026-12-12T10:01:00Z" });
    expect(leadAdsPollInterval(tested, start, start + 1_000)).toBe(false);
  });

  it("does not poll with no endpoint or nobody waiting", () => {
    expect(leadAdsPollInterval(null, start, start)).toBe(false);
    expect(leadAdsPollInterval(endpoint(), null, start)).toBe(false);
  });

  it("names the state the panel shows", () => {
    const e = endpoint();
    expect(leadAdsWaitState(e, { started: true, expired: false })).toBe(
      "waiting"
    );
    expect(leadAdsWaitState(e, { started: true, expired: true })).toBe(
      "timed-out"
    );
    expect(leadAdsWaitState(e, { started: false, expired: false })).toBe(
      "idle"
    );
    expect(
      leadAdsWaitState(endpoint({ deliveries: 3 }), {
        started: true,
        expired: false,
      })
    ).toBe("received");
  });
});

describe("lead ads helpers", () => {
  it("masks all but the last four characters", () => {
    expect(maskKey("k_live_abcdef123456")).toBe("••••••••••••3456");
    expect(maskKey("abc")).toBe("••••");
  });

  it("reads tags typed with commas", () => {
    expect(parseTags(" vip, google ads ,,vip ")).toEqual(["vip", "google ads"]);
  });

  it("reads no endpoint as null", () => {
    expect(toLeadAdsEndpoint(null)).toBeNull();
    expect(toLeadAdsEndpoint({ url: "x" })).toBeNull();
    expect(toLeadAdsEndpoint(endpoint())).toEqual(endpoint());
  });
});

describe("leadAdsSaveMessage", () => {
  it("names a list the workspace does not have", () => {
    const e = new ConnectionsError(
      "listId is not a list in this workspace",
      "BAD_REQUEST",
      400
    );
    expect(leadAdsSaveMessage(e)).toMatch(/Pick another list/);
  });

  it("names a form id the server cannot take", () => {
    const e = new ConnectionsError(
      "formId must be numeric",
      "BAD_REQUEST",
      400
    );
    expect(leadAdsSaveMessage(e)).toMatch(/Send test data again/);
  });

  it("falls back to the server's message for anything else", () => {
    expect(leadAdsSaveMessage(new Error("Boom"))).toBe(
      "Couldn't save that form. Boom"
    );
  });
});
