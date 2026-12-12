import { describe, expect, it } from "vitest";

import {
  completeRules,
  SLACK_TOPICS,
  slackTestMessage,
  toSlackAlerts,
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
