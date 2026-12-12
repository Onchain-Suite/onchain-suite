"use client";

import { integration, request } from "./connections.service";
import type {
  SlackAlertRule,
  SlackAlerts,
  SlackChannel,
  SlackTestResult,
} from "./contracts";
import {
  toSlackAlerts,
  toSlackAlertsBody,
  toSlackChannels,
  toSlackTestResult,
} from "./utils/slack-alerts";

export type * from "./contracts/slack";

const TIMEOUT_MS = 15_000;
const url = (path: string) => integration(`slack/${path}`);

/**
 * Slack alerts (docs/backend.md, 2026-12-12): the channels the app can post
 * to, the rule per topic, and a test post. OWNER/ADMIN only; a route this
 * server lacks throws `NOT_DEPLOYED`, which the panel shows as "Not available
 * yet".
 */
export const slackService = {
  async channels(
    signal?: AbortSignal,
    orgId?: string
  ): Promise<SlackChannel[]> {
    const data = await request(
      { method: "GET", url: url("channels"), signal, timeout: TIMEOUT_MS },
      orgId
    );
    return toSlackChannels(data);
  },

  async alerts(signal?: AbortSignal, orgId?: string): Promise<SlackAlerts> {
    const data = await request(
      { method: "GET", url: url("alerts"), signal, timeout: TIMEOUT_MS },
      orgId
    );
    return toSlackAlerts(data);
  },

  /** Saves every rule at once; answers what the server kept. */
  async saveAlerts(
    rules: SlackAlertRule[],
    orgId?: string
  ): Promise<SlackAlerts> {
    const data = await request(
      {
        method: "PUT",
        url: url("alerts"),
        data: toSlackAlertsBody(rules),
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return toSlackAlerts(data);
  },

  async test(channelId: string, orgId?: string): Promise<SlackTestResult> {
    const data = await request(
      {
        method: "POST",
        url: url("test"),
        data: { channelId },
        timeout: TIMEOUT_MS,
      },
      orgId
    );
    return toSlackTestResult(data);
  },
};
