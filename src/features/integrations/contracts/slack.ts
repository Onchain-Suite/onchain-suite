/**
 * Slack alerts (docs/backend.md, 2026-12-12). Types only. Connecting is the
 * shared OAuth flow (`/organization/integrations/oauth/slack/authorize`);
 * these routes read the workspace's channels and the per-topic alert rules.
 */

/** The events that can post to a Slack channel. */
export type SlackAlertTopic =
  | "contact.created"
  | "contact.unsubscribed"
  | "campaign.sent"
  | "import.completed"
  | "sending.suspended"
  | "automation.failed"
  | "wallet.large_transfer";

/** One topic's rule. `channelId` null: chosen nowhere yet, so nothing posts. */
export interface SlackAlertRule {
  topic: SlackAlertTopic;
  channelId: string | null;
  enabled: boolean;
}

/** One channel the bot can post to. */
export interface SlackChannel {
  id: string;
  name: string;
  isPrivate: boolean;
}

/** `GET /organization/integrations/slack/channels`. */
export interface SlackChannelList {
  channels: SlackChannel[];
}

/** `GET` and `PUT /organization/integrations/slack/alerts`. `team` is the
 *  Slack workspace name, null when the backend does not know it. */
export interface SlackAlerts {
  team: string | null;
  rules: SlackAlertRule[];
}

/** `PUT /organization/integrations/slack/alerts` body: every rule. */
export interface SlackAlertsBody {
  rules: SlackAlertRule[];
}

/** `POST /organization/integrations/slack/test` body. */
export interface SlackTestBody {
  channelId: string;
}

/** `POST /organization/integrations/slack/test`. `error` is Slack's reason
 *  (`not_in_channel`, ...) when `ok` is false. */
export interface SlackTestResult {
  ok: boolean;
  error: string | null;
}
