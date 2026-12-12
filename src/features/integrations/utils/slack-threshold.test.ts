import { describe, expect, it } from "vitest";

import type { SlackAlertRule } from "../contracts";
import {
  checkThreshold,
  hasThreshold,
  toSlackThreshold,
  toThresholdDraft,
} from "./slack-threshold";

const TOKEN = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48";
const draft = (minUsd = "", tokenAddress = "", minTokenAmount = "") => ({
  minUsd,
  tokenAddress,
  minTokenAmount,
});
const rule = (threshold: SlackAlertRule["threshold"]): SlackAlertRule => ({
  topic: "wallet.large_transfer",
  channelId: "C1",
  enabled: true,
  error: null,
  threshold,
});

describe("checkThreshold", () => {
  it("takes a USD minimum on its own", () => {
    expect(checkThreshold(draft("10000"), true)).toEqual({
      ok: true,
      threshold: { minUsd: 10000, tokenAddress: null, minTokenAmount: null },
    });
  });

  it("takes a token and amount, keeping the amount a string", () => {
    expect(checkThreshold(draft("", TOKEN, "2500.5"), true)).toEqual({
      ok: true,
      threshold: {
        minUsd: null,
        tokenAddress: TOKEN,
        minTokenAmount: "2500.5",
      },
    });
  });

  it("refuses amounts that are not above 0", () => {
    for (const v of ["0", "-5", "abc", "1e3x"]) {
      const c = checkThreshold(draft(v), true);
      expect(c.ok || c.errors.minUsd).toBe("Enter a USD amount above 0.");
    }
    const c = checkThreshold(draft("", TOKEN, "1,000"), true);
    expect(c.ok ? null : c.errors.minTokenAmount).toMatch(/above 0/);
  });

  it("refuses an address that is not 0x plus 40 hex", () => {
    for (const a of ["0x123", TOKEN.slice(2), `${TOKEN.slice(0, 41)}Z`]) {
      const c = checkThreshold(draft("", a, "1"), true);
      expect(c.ok ? null : c.errors.tokenAddress).toMatch(/0x then 40/);
    }
  });

  it("needs the token and its amount together", () => {
    const noAmount = checkThreshold(draft("", TOKEN), true);
    expect(noAmount.ok ? null : noAmount.errors.minTokenAmount).toMatch(
      /minimum amount/
    );
    const noToken = checkThreshold(draft("", "", "5"), true);
    expect(noToken.ok ? null : noToken.errors.tokenAddress).toMatch(
      /token contract/
    );
  });

  it("needs a limit while on, and clears it while off", () => {
    const on = checkThreshold(draft(), true);
    expect(on.ok ? null : on.errors.form).toMatch(/turn this alert off/);
    expect(checkThreshold(draft(), false)).toEqual({
      ok: true,
      threshold: null,
    });
  });
});

describe("reading and showing a threshold", () => {
  it("reads the server's threshold and drops an empty one", () => {
    expect(
      toSlackThreshold({ minUsd: 5, tokenAddress: "", minTokenAmount: null })
    ).toEqual({
      minUsd: 5,
      tokenAddress: null,
      minTokenAmount: null,
    });
    expect(toSlackThreshold({ minUsd: null })).toBeNull();
    expect(toSlackThreshold(null)).toBeNull();
  });

  it("knows when a rule has a limit to post on", () => {
    expect(hasThreshold(rule(null))).toBe(false);
    expect(
      hasThreshold(
        rule({ minUsd: 1, tokenAddress: null, minTokenAmount: null })
      )
    ).toBe(true);
    expect(
      hasThreshold(
        rule({ minUsd: null, tokenAddress: TOKEN, minTokenAmount: null })
      )
    ).toBe(false);
  });

  it("fills the fields from a saved threshold", () => {
    expect(
      toThresholdDraft({
        minUsd: 250,
        tokenAddress: null,
        minTokenAmount: null,
      })
    ).toEqual(draft("250"));
    expect(toThresholdDraft(null)).toEqual(draft());
  });
});
