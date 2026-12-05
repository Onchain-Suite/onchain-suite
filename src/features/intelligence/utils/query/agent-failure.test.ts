import { describe, expect, it } from "vitest";

import {
  formatAgentFailureReport,
  guidanceForAgentFailure,
  toAgentFailureReport,
} from "./agent-failure";

describe("agent failure guidance names the meter that ran out", () => {
  it("onchain credits", () => {
    for (const m of [
      "Onchain credit allowance exhausted for this billing period. Top up your wallet to continue usage-based, or upgrade your plan.",
      "CREDITS_EXCEEDED",
      "ONCHAIN_CREDITS_EXHAUSTED",
    ]) {
      expect(guidanceForAgentFailure(m, 402)).toMatch(/Onchain credits/);
    }
  });

  it("AI credits", () => {
    for (const m of [
      "AI credit allowance exhausted for this billing period.",
      "AI_CREDITS_EXCEEDED",
    ]) {
      expect(guidanceForAgentFailure(m, 402)).toMatch(/AI credit allowance/);
    }
  });
});

describe("plan limit guidance", () => {
  it("matches the PLAN_LIMIT_EXCEEDED code", () => {
    expect(guidanceForAgentFailure("PLAN_LIMIT_EXCEEDED", 402)).toMatch(
      /plan limit/
    );
  });

  it("a generic sentence containing credit falls through", () => {
    expect(
      guidanceForAgentFailure("Your credit card was declined", 500)
    ).toBeUndefined();
    expect(
      guidanceForAgentFailure("Credits are shown in the header", 503)
    ).toMatch(/temporarily/);
  });
});

describe("guidanceForAgentFailure fallbacks", () => {
  it("explains a not-configured agent", () => {
    expect(
      guidanceForAgentFailure("GoldRush MCP is not configured", 503)
    ).toMatch(/isn't enabled on this backend/);
  });

  it("falls back to a 503 hint, else undefined", () => {
    expect(guidanceForAgentFailure("boom", 503)).toMatch(/temporarily/);
    expect(guidanceForAgentFailure("boom", 500)).toBeUndefined();
  });

  it("recognises rate limits", () => {
    expect(guidanceForAgentFailure("Too many requests", 429)).toMatch(
      /faster than the API allows/
    );
  });
});

describe("toAgentFailureReport", () => {
  it("reads status, request id and conversation id from a nested axios-like error", () => {
    const error = Object.assign(new Error("Request failed"), {
      response: { status: 402, data: { message: "ignored" } },
      requestId: "req_1",
    });
    const report = toAgentFailureReport(error, { prompt: "who holds ABC?" });
    expect(report).toMatchObject({
      message: "Request failed",
      statusCode: 402,
      requestId: "req_1",
      prompt: "who holds ABC?",
    });
    expect(Number.isNaN(Date.parse(report.at))).toBe(false);
  });

  it("uses a default message and the context conversation id", () => {
    const report = toAgentFailureReport({}, { conversationId: "conv_1" });
    expect(report.message).toBe("Failed to run the on-chain agent");
    expect(report.conversationId).toBe("conv_1");
  });

  it("digs the message out of a plain response object", () => {
    const report = toAgentFailureReport(
      { response: { status: 503, data: { message: "AI_CREDITS_EXCEEDED" } } },
      {}
    );
    expect(report.message).toBe("AI_CREDITS_EXCEEDED");
    expect(report.guidance).toMatch(/AI credit allowance/);
  });
});

describe("formatAgentFailureReport", () => {
  it("lists guidance first, then the diagnostic lines", () => {
    const text = formatAgentFailureReport({
      message: "m",
      guidance: "g",
      statusCode: 503,
      requestId: "r",
      at: "2026-01-01T00:00:00.000Z",
    });
    expect(text.split("\n")).toEqual([
      "g",
      "",
      "Time: 2026-01-01T00:00:00.000Z",
      "Status: 503",
      "Request ID: r",
      "Message: m",
    ]);
  });
});
