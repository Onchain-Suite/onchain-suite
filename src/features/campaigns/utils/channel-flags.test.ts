import { describe, expect, it } from "vitest";

import {
  formatRecipientCount,
  getChannelFlags,
  immediateChannelName,
  previewHeading,
  recipientLabel,
} from "./channel-flags";

describe("getChannelFlags", () => {
  it("treats email as the only non-wallet channel", () => {
    expect(getChannelFlags("email").isWallet).toBe(false);
    expect(getChannelFlags(undefined).isWallet).toBe(false);
    for (const ch of [
      "in-app-push",
      "telegram",
      "discord",
      "whatsapp",
      "sms",
      "x",
      "farcaster",
    ] as const) {
      expect(getChannelFlags(ch).isWallet).toBe(true);
    }
  });

  it("sets exactly one specific flag", () => {
    const f = getChannelFlags("sms");
    expect(f.isSms).toBe(true);
    expect(f.isPush).toBe(false);
    expect(f.isTelegram).toBe(false);
  });
});

describe("recipient copy", () => {
  it("pluralizes by channel kind", () => {
    expect(formatRecipientCount(1, true)).toBe("1 wallet");
    expect(formatRecipientCount(1200, true)).toBe("1,200 wallets");
    expect(formatRecipientCount(1, false)).toBe("1 recipient");
    expect(formatRecipientCount(0, false)).toBe("0 recipients");
  });

  it("falls back to a placeholder without an estimate", () => {
    expect(recipientLabel(null, true)).toBe("Wallet-reachable contacts");
    expect(recipientLabel(null, false)).toBe("Your selected audience");
    expect(recipientLabel(3, false)).toBe("3 recipients");
  });
});

describe("preview copy", () => {
  it("heads the preview pane per channel", () => {
    expect(previewHeading(getChannelFlags("sms"))).toBe("SMS preview");
    expect(previewHeading(getChannelFlags("in-app-push"))).toBe(
      "Notification preview"
    );
    expect(previewHeading(getChannelFlags("email"))).toBe("Inbox preview");
  });

  it("names the immediate-send channel, defaulting to In-app push", () => {
    expect(immediateChannelName(getChannelFlags("telegram"))).toBe("Telegram");
    expect(immediateChannelName(getChannelFlags("x"))).toBe("In-app push");
  });
});
