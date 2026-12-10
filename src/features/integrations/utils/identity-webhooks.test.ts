import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { IdentityWebhook } from "../contracts";
import {
  identityWebhookState,
  identityWebhookStatus,
  toIdentityWebhook,
} from "./identity-webhooks";

const hook = (over: Partial<IdentityWebhook> = {}): IdentityWebhook => ({
  url: "https://api.onchainsuite.com/api/v1/webhooks/identity/privy/abc",
  secretSet: false,
  lastReceivedAt: null,
  events: ["user.created"],
  ...over,
});

describe("toIdentityWebhook", () => {
  it("reads the agreed shape", () => {
    expect(
      toIdentityWebhook({
        url: " https://x/hook ",
        secretSet: true,
        lastReceivedAt: "2026-12-10T10:00:00Z",
        events: ["user.created", "", 4, "user.linked_account"],
      })
    ).toEqual({
      url: "https://x/hook",
      secretSet: true,
      lastReceivedAt: "2026-12-10T10:00:00Z",
      events: ["user.created", "user.linked_account"],
    });
  });

  it("is null without a URL, and defaults the rest", () => {
    expect(toIdentityWebhook({ secretSet: true })).toBeNull();
    expect(toIdentityWebhook(null)).toBeNull();
    expect(toIdentityWebhook({ url: "https://x" })).toEqual({
      url: "https://x",
      secretSet: false,
      lastReceivedAt: null,
      events: [],
    });
  });
});

describe("identityWebhookState / identityWebhookStatus", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T12:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("says nothing before a secret is saved", () => {
    expect(identityWebhookState(null)).toBe("unset");
    expect(identityWebhookState(hook())).toBe("unset");
    expect(identityWebhookStatus(hook())).toBeNull();
  });

  it("waits for the first event once a secret is saved", () => {
    expect(identityWebhookState(hook({ secretSet: true }))).toBe("waiting");
    expect(identityWebhookStatus(hook({ secretSet: true }))).toBe(
      "Waiting for the first event"
    );
  });

  it("says when the last event came in", () => {
    const w = hook({ secretSet: true, lastReceivedAt: "2026-12-10T09:00:00Z" });
    expect(identityWebhookState(w)).toBe("receiving");
    expect(identityWebhookStatus(w)).toBe("Last event 3 hours ago");
  });
});
