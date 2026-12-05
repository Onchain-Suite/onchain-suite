import { describe, expect, it } from "vitest";

import { channelSendOutcome, inAppPushSuccessMessage } from "./launch-outcome";
import {
  SMS_SEND_COPY,
  WHATSAPP_SEND_COPY,
} from "@/campaigns/constants/campaign-form";

describe("channelSendOutcome", () => {
  it("treats a queued send as done", () => {
    expect(channelSendOutcome({ status: "queued" }, SMS_SEND_COPY)).toEqual({
      level: "success",
      message: SMS_SEND_COPY.queued,
      done: true,
    });
  });

  it("reports ok:false with nothing sent as an error, preferring the backend text", () => {
    expect(
      channelSendOutcome({ ok: false, reason: "no number" }, SMS_SEND_COPY)
    ).toMatchObject({ level: "error", message: "no number", done: false });
    expect(channelSendOutcome({ ok: false }, WHATSAPP_SEND_COPY).message).toBe(
      WHATSAPP_SEND_COPY.failedFallback
    );
  });

  it("warns when nobody was reached, and does not advance", () => {
    expect(channelSendOutcome({ sent: 0 }, SMS_SEND_COPY)).toMatchObject({
      level: "warning",
      done: false,
    });
  });

  it("confirms a real send with a pluralised count", () => {
    expect(channelSendOutcome({ sent: 1 }, SMS_SEND_COPY).message).toBe(
      "SMS sent to 1 wallet."
    );
    expect(channelSendOutcome({ sent: 3 }, WHATSAPP_SEND_COPY).message).toBe(
      "WhatsApp template sent to 3 wallets."
    );
  });
});

describe("inAppPushSuccessMessage", () => {
  it("pluralises the wallet count", () => {
    expect(inAppPushSuccessMessage(1, 0)).toBe(
      "Push sent to 1 wallet (0 delivered live)."
    );
    expect(inAppPushSuccessMessage(2, 2)).toBe(
      "Push sent to 2 wallets (2 delivered live)."
    );
  });
});
