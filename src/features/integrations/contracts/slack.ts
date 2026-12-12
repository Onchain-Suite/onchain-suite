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

/**
 * When a `wallet.large_transfer` alert posts. Any limit set must be met; an
 * enabled rule needs at least one (onchain-backend, 2026-12-12).
 */
export interface SlackAlertThreshold {
  /** Minimum USD value of the transfer. */
  minUsd: number | null;
  /** ERC-20 contract, `0x` plus 40 hex; pairs with `minTokenAmount`. */
  tokenAddress: string | null;
  /** Minimum amount of that token, as a decimal string (no float rounding). */
  minTokenAmount: string | null;
}

/** One topic's rule. `channelId` null: chosen nowhere yet, so nothing posts. */
export interface SlackAlertRule {
  topic: SlackAlertTopic;
  channelId: string | null;
  enabled: boolean;
  /**
   * Slack's code from the last failed post for this rule (`channel_not_found`,
   * `not_in_channel`, `is_archived`, ...), null when the last post went
   * through. Read-only: the server keeps it, a PUT does not need to send it
   * (onchain-backend, 2026-12-12).
   */
  error: string | null;
  /** Only `wallet.large_transfer` uses it; other topics leave it off. */
  threshold?: SlackAlertThreshold | null;
}

/** One channel the bot can post to. */
export interface SlackChannel {
  id: string;
  name: string;
  isPrivate: boolean;
}

/** `GET /organization/integrations/slack/channels`. Answers 400
 *  `SLACK_NOT_CONNECTED` before Slack is connected and 400
 *  `SLACK_RECONNECT_REQUIRED` once Slack has rejected the token. */
export interface SlackChannelList {
  channels: SlackChannel[];
}

/** `GET` and `PUT /organization/integrations/slack/alerts`. `team` is the
 *  Slack workspace name, null when the backend does not know it. */
export interface SlackAlerts {
  team: string | null;
  rules: SlackAlertRule[];
}

/** A rule as sent: the server keeps `error`, so it is not sent back. */
export type SlackAlertRuleInput = Omit<SlackAlertRule, "error">;

/** `PUT /organization/integrations/slack/alerts` body: every rule. */
export interface SlackAlertsBody {
  rules: SlackAlertRuleInput[];
}

/** `POST /organization/integrations/slack/test` body. */
export interface SlackTestBody {
  channelId: string;
}

/** `POST /organization/integrations/slack/test`. `error` is Slack's reason
 *  (`not_in_channel`, ...) when `ok` is false, or ours: `not_connected`,
 *  `token_refresh_failed` (2026-12-12). */
export interface SlackTestResult {
  ok: boolean;
  error: string | null;
}
