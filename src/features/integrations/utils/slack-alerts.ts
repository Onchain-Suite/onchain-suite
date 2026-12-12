import { isJsonObject } from "@/lib/utils";

import type {
  SlackAlertRule,
  SlackAlerts,
  SlackAlertTopic,
  SlackChannel,
  SlackTestResult,
} from "../contracts";

/* Slack alert rules: the topic copy, reading the server's answer and editing
 * one rule. Pure: no React, no network. */

export interface SlackTopicCopy {
  label: string;
  /** When it posts, in plain words. */
  when: string;
}

/** Table order. */
export const SLACK_TOPICS: readonly SlackAlertTopic[] = [
  "contact.created",
  "contact.unsubscribed",
  "campaign.sent",
  "import.completed",
  "automation.failed",
  "sending.suspended",
  "wallet.large_transfer",
];

export const SLACK_TOPIC_COPY: Record<SlackAlertTopic, SlackTopicCopy> = {
  "contact.created": {
    label: "New contact",
    when: "Someone joins your audience.",
  },
  "contact.unsubscribed": {
    label: "Unsubscribe",
    when: "Someone unsubscribes.",
  },
  "campaign.sent": {
    label: "Campaign sent",
    when: "A campaign finishes sending.",
  },
  "import.completed": {
    label: "Import finished",
    when: "A contact import is done.",
  },
  "automation.failed": {
    label: "Loop failed",
    when: "A Loop step fails for a contact.",
  },
  "sending.suspended": {
    label: "Sending paused",
    when: "Email sending is paused on your workspace.",
  },
  "wallet.large_transfer": {
    label: "Large transfer",
    when: "A wallet in your audience moves a large amount.",
  },
};

const isTopic = (v: unknown): v is SlackAlertTopic =>
  typeof v === "string" && v in SLACK_TOPIC_COPY;

/** One rule per topic, in table order: a topic the server did not send is
 *  off and has no channel. */
export function completeRules(
  rules: readonly SlackAlertRule[]
): SlackAlertRule[] {
  return SLACK_TOPICS.map(
    (topic) =>
      rules.find((r) => r.topic === topic) ?? {
        topic,
        channelId: null,
        enabled: false,
      }
  );
}

export function toSlackAlerts(raw: unknown): SlackAlerts {
  const obj = isJsonObject(raw) ? raw : {};
  const list = Array.isArray(obj.rules) ? obj.rules : [];
  const rules: SlackAlertRule[] = [];
  for (const r of list) {
    if (!isJsonObject(r) || !isTopic(r.topic)) continue;
    rules.push({
      topic: r.topic,
      channelId: typeof r.channelId === "string" ? r.channelId : null,
      enabled: r.enabled === true,
    });
  }
  return {
    team: typeof obj.team === "string" && obj.team ? obj.team : null,
    rules: completeRules(rules),
  };
}

export function toSlackChannels(raw: unknown): SlackChannel[] {
  const list =
    isJsonObject(raw) && Array.isArray(raw.channels) ? raw.channels : [];
  return list.flatMap((c) =>
    isJsonObject(c) && typeof c.id === "string" && typeof c.name === "string"
      ? [{ id: c.id, name: c.name, isPrivate: c.isPrivate === true }]
      : []
  );
}

export function toSlackTestResult(raw: unknown): SlackTestResult {
  const obj = isJsonObject(raw) ? raw : {};
  return {
    ok: obj.ok === true,
    error: typeof obj.error === "string" ? obj.error : null,
  };
}

/**
 * Every rule with one topic changed. Choosing a channel for a topic that has
 * none turns it on, since that is what picking a channel means; clearing the
 * channel turns it off, since it has nowhere to post.
 */
export function updateRule(
  rules: readonly SlackAlertRule[],
  topic: SlackAlertTopic,
  patch: Partial<Omit<SlackAlertRule, "topic">>
): SlackAlertRule[] {
  return completeRules(rules).map((r) => {
    if (r.topic !== topic) return r;
    const next = { ...r, ...patch };
    if (patch.channelId !== undefined && patch.enabled === undefined) {
      if (!r.channelId && patch.channelId) next.enabled = true;
      if (!patch.channelId) next.enabled = false;
    }
    return next;
  });
}

/** What a failed test means, in plain words. */
export function slackTestMessage(result: SlackTestResult): string {
  if (result.ok) return "Test sent. Check the channel.";
  switch (result.error) {
    case "not_in_channel":
      return "The app isn't in that channel. Invite it there with /invite, then try again.";
    case "channel_not_found":
      return "That channel no longer exists. Pick another.";
    case "is_archived":
      return "That channel is archived. Pick another.";
    case "token_revoked":
    case "invalid_auth":
    case "account_inactive":
      return "Slack disconnected this app. Connect Slack again.";
    default:
      return "Slack didn't take the test message. Try again.";
  }
}
