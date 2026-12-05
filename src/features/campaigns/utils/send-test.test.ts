import { describe, expect, it } from "vitest";

import { friendlySendTestError, isLikelyEmail } from "./send-test";

describe("isLikelyEmail", () => {
  it("accepts plain addresses and rejects obvious non-emails", () => {
    expect(isLikelyEmail(" a@b.co ")).toBe(true);
    expect(isLikelyEmail("a@b")).toBe(false);
    expect(isLikelyEmail("a b@c.com")).toBe(false);
  });
});

describe("friendlySendTestError", () => {
  it("maps sender and content rejections to actions", () => {
    expect(
      friendlySendTestError(new Error("[HTTP 400] SENDER_NOT_VERIFIED"))
    ).toMatch(/choose a verified sender/);
    expect(friendlySendTestError(new Error("empty body"))).toMatch(
      /add email content/
    );
  });

  it("strips the HTTP prefix and falls back for non-errors", () => {
    expect(friendlySendTestError(new Error("[HTTP 500] Boom"))).toBe("Boom");
    expect(friendlySendTestError("x")).toBe("Couldn't send the test email.");
  });
});
