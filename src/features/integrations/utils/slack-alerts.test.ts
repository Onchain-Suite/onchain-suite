import { describe, expect, it } from "vitest";

import {
  completeRules,
  SLACK_TOPICS,
  slackErrorMessage,
  slackTestMessage,
  toSlackAlerts,
  toSlackAlertsBody,
  updateRule,
} from "./slack-alerts";

describe("slack alert rules", () => {
  it("fills in every topic, off and without a channel", () => {
    const rules = completeRules([]);
    expect(rules.map((r) => r.topic)).toEqual(SLACK_TOPICS);
    expect(rules.every((r) => !r.enabled && r.channelId === null)).toBe(true);
  });

  it("reads the server's answer and drops topics it does not know", () => {
    const a = toSlackAlerts({
      team: "Acme",
      rules: [
        { topic: "campaign.sent", channelId: "C1", enabled: true },
        { topic: "made.up", channelId: "C2", enabled: true },
      ],
    });
    expect(a.team).toBe("Acme");
    expect(a.rules).toHaveLength(SLACK_TOPICS.length);
    expect(a.rules.find((r) => r.topic === "campaign.sent")?.enabled).toBe(
      true
    );
  });

  it("turns a topic on when it first gets a channel, off when it loses it", () => {
    const on = updateRule([], "contact.created", { channelId: "C1" });
    expect(on.find((r) => r.topic === "contact.created")).toMatchObject({
      channelId: "C1",
      enabled: true,
    });
    const off = updateRule(on, "contact.created", { channelId: null });
    expect(off.find((r) => r.topic === "contact.created")).toMatchObject({
      channelId: null,
      enabled: false,
    });
  });

  it("explains Slack's test errors in plain words", () => {
    expect(slackTestMessage({ ok: false, error: "not_in_channel" })).toMatch(
      /\/invite/
    );
    expect(slackTestMessage({ ok: true, error: null })).toMatch(/Test sent/);
  });
});

describe("slack delivery errors", () => {
  it("keeps the last Slack error on a rule and drops blanks", () => {
    const a = toSlackAlerts({
      team: "Acme",
      rules: [
        {
          topic: "campaign.sent",
          channelId: "C1",
          enabled: true,
          error: "is_archived",
        },
        {
          topic: "import.completed",
          channelId: "C2",
          enabled: true,
          error: "",
        },
      ],
    });
    const byTopic = new Map(a.rules.map((r) => [r.topic, r.error]));
    expect(byTopic.get("campaign.sent")).toBe("is_archived");
    expect(byTopic.get("import.completed")).toBeNull();
  });

  it("clears the error once a new channel is picked, not on a toggle", () => {
    const rules = completeRules([
      {
        topic: "campaign.sent",
        channelId: "C1",
        enabled: true,
        error: "is_archived",
      },
    ]);
    const toggled = updateRule(rules, "campaign.sent", { enabled: false });
    expect(toggled.find((r) => r.topic === "campaign.sent")?.error).toBe(
      "is_archived"
    );
    const moved = updateRule(rules, "campaign.sent", { channelId: "C9" });
    expect(moved.find((r) => r.topic === "campaign.sent")?.error).toBeNull();
  });

  it("says each error in plain words", () => {
    expect(slackErrorMessage("is_archived")).toBe(
      "Channel was archived, pick another."
    );
    expect(slackErrorMessage("not_in_channel")).toMatch(/\/invite/);
    expect(slackErrorMessage("something_new")).toMatch(/Send a test/);
    expect(slackTestMessage({ ok: false, error: "not_connected" })).toMatch(
      /Connect Slack again/
    );
    expect(
      slackTestMessage({ ok: false, error: "token_refresh_failed" })
    ).toMatch(/Connect Slack again/);
  });
});

describe("large transfer alerts", () => {
  const TOKEN = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48";

  it("reads the threshold on the large-transfer rule only", () => {
    const a = toSlackAlerts({
      rules: [
        {
          topic: "wallet.large_transfer",
          channelId: "C1",
          enabled: true,
          error: null,
          threshold: {
            minUsd: 50000,
            tokenAddress: TOKEN,
            minTokenAmount: "10",
          },
        },
        {
          topic: "campaign.sent",
          channelId: "C1",
          enabled: true,
          threshold: { minUsd: 1 },
        },
      ],
    });
    const byTopic = new Map(a.rules.map((r) => [r.topic, r]));
    expect(byTopic.get("wallet.large_transfer")?.threshold).toEqual({
      minUsd: 50000,
      tokenAddress: TOKEN,
      minTokenAmount: "10",
    });
    expect(byTopic.get("campaign.sent")?.threshold).toBeUndefined();
  });

  it("does not turn a large-transfer alert on before it has a limit", () => {
    const none = updateRule(completeRules([]), "wallet.large_transfer", {
      channelId: "C1",
    });
    expect(none.find((r) => r.topic === "wallet.large_transfer")?.enabled).toBe(
      false
    );

    const limited = updateRule(
      completeRules([
        {
          topic: "wallet.large_transfer",
          channelId: null,
          enabled: false,
          error: null,
          threshold: { minUsd: 1000, tokenAddress: null, minTokenAmount: null },
        },
      ]),
      "wallet.large_transfer",
      { channelId: "C1" }
    );
    expect(
      limited.find((r) => r.topic === "wallet.large_transfer")?.enabled
    ).toBe(true);
  });
});

describe("toSlackAlertsBody", () => {
  it("drops the read-only error and keeps a threshold where there is one", () => {
    const body = toSlackAlertsBody([
      {
        topic: "campaign.sent",
        channelId: "C1",
        enabled: true,
        error: "is_archived",
      },
      {
        topic: "wallet.large_transfer",
        channelId: "C2",
        enabled: true,
        error: null,
        threshold: { minUsd: 5000, tokenAddress: null, minTokenAmount: null },
      },
    ]);
    expect(body.rules).toEqual([
      { topic: "campaign.sent", channelId: "C1", enabled: true },
      {
        topic: "wallet.large_transfer",
        channelId: "C2",
        enabled: true,
        threshold: { minUsd: 5000, tokenAddress: null, minTokenAmount: null },
      },
    ]);
  });
});
