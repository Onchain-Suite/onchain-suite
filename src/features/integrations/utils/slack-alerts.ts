import { isJsonObject } from "@/lib/utils";

import type {
  SlackAlertRule,
  SlackAlerts,
  SlackAlertsBody,
  SlackAlertTopic,
  SlackChannel,
  SlackTestResult,
} from "../contracts";
import {
  hasThreshold,
  THRESHOLD_TOPIC,
  toSlackThreshold,
} from "./slack-threshold";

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
    when: "A campaign finishes sending: email and channel posts (Discord, Telegram, Farcaster, X, WhatsApp).",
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
    when: "A wallet in your audience moves more than the limit you set.",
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
        error: null,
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
      error: typeof r.error === "string" && r.error ? r.error : null,
      ...(r.topic === THRESHOLD_TOPIC
        ? { threshold: toSlackThreshold(r.threshold) }
        : {}),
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
 * none turns it on, since that is what picking a channel means (except a
 * large-transfer alert with no limit yet); clearing the channel turns it
 * off, since it has nowhere to post.
 */
export function updateRule(
  rules: readonly SlackAlertRule[],
  topic: SlackAlertTopic,
  patch: Partial<Omit<SlackAlertRule, "topic">>
): SlackAlertRule[] {
  return completeRules(rules).map((r) => {
    if (r.topic !== topic) return r;
    const next = { ...r, ...patch };
    // A new channel is a fresh start: the old channel's error is not its.
    if (patch.channelId !== undefined && patch.channelId !== r.channelId)
      next.error = null;
    if (patch.channelId !== undefined && patch.enabled === undefined) {
      // A large-transfer alert has nothing to post on until it has a limit.
      if (
        !r.channelId &&
        patch.channelId &&
        (topic !== THRESHOLD_TOPIC || hasThreshold(next))
      )
        next.enabled = true;
      if (!patch.channelId) next.enabled = false;
    }
    return next;
  });
}

/** A Slack or server error code in plain words. */
export function slackErrorMessage(code: string): string {
  switch (code) {
    case "not_in_channel":
      return "The app isn't in that channel. Invite it there with /invite, then try again.";
    case "channel_not_found":
      return "That channel no longer exists. Pick another.";
    case "is_archived":
      return "Channel was archived, pick another.";
    case "not_connected":
    case "token_refresh_failed":
    case "token_revoked":
    case "invalid_auth":
    case "account_inactive":
      return "Slack disconnected this app. Connect Slack again.";
    default:
      return "Slack didn't take the last message. Send a test to check.";
  }
}

/** What a test post's answer means, in plain words. */
export function slackTestMessage(result: SlackTestResult): string {
  if (result.ok) return "Test sent. Check the channel.";
  return result.error
    ? slackErrorMessage(result.error)
    : "Slack didn't take the test message. Try again.";
}

/** The PUT body: every rule, without the read-only `error`. */
export function toSlackAlertsBody(
  rules: readonly SlackAlertRule[]
): SlackAlertsBody {
  return {
    rules: rules.map((r) => ({
      topic: r.topic,
      channelId: r.channelId,
      enabled: r.enabled,
      ...(r.threshold === undefined ? {} : { threshold: r.threshold }),
    })),
  };
}
