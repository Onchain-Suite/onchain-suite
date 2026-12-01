import { isJsonObject } from "@/lib/utils";

import type { IssueGraphNode } from "./builder-issues";

/*
 * Per-step setup checks: is this one step fully configured? Split out of
 * builder-issues.ts (CLAUDE.md 15.5) along the seam it already had: that file
 * builds and merges the issue LIST, this decides whether one step belongs on
 * it. builder-issues re-exports everything here, so callers are unchanged.
 */

const asText = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

/**
 * A trigger type whose event is baked into the preset server-side
 * (`swap_completed` → `Swap`/`TokenExchange`, `holder_acquired` → `Transfer`
 * from the zero address, …). These must NOT ask the user to choose an event -
 * only the generic `onchain_event` does.
 */
const GENERIC_ONCHAIN_TRIGGERS = new Set([
  "onchain",
  "trigger",
  "onchain_event",
]);

/** Triggers that watch nothing on-chain, so they need no contract at all. */
const OFFCHAIN_TRIGGERS = new Set([
  "segment_entered",
  "segment_exited",
  "list_joined",
  "form_submitted",
  "email_opened",
  "email_clicked",
  "tag_added",
  "campaign_completed",
  "health_threshold",
]);

/** Placeholder labels older graphs stored in place of a real selection. */
const PLACEHOLDERS = new Set([
  "select contract",
  "select event",
  "select a contract",
  "select an event",
]);

const field = (data: Record<string, unknown>, key: string): string => {
  const value = asText(data[key]);
  return PLACEHOLDERS.has(value.toLowerCase()) ? "" : value;
};

/**
 * "2 days" / "45m" / "1 hour" → seconds. The wait step stores prose, the
 * runtime needs a positive number (`INVALID_WAIT_CONFIG`), so the builder
 * converts rather than letting publish fail on it. Returns 0 when unparseable.
 */
export const parseDurationToSeconds = (input: unknown): number => {
  if (typeof input === "number")
    return Number.isFinite(input) && input > 0 ? Math.round(input) : 0;
  const text = asText(input).toLowerCase();
  if (text.length === 0) return 0;
  const units: [RegExp, number][] = [
    [/(\d+(?:\.\d+)?)\s*(?:w|week|weeks)\b/, 604800],
    [/(\d+(?:\.\d+)?)\s*(?:d|day|days)\b/, 86400],
    [/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/, 3600],
    [/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/, 60],
    [/(\d+(?:\.\d+)?)\s*(?:s|sec|secs|second|seconds)\b/, 1],
  ];
  let total = 0;
  for (const [pattern, multiplier] of units) {
    const match = text.match(pattern);
    if (match) total += Number(match[1]) * multiplier;
  }
  if (total > 0) return Math.round(total);
  // A bare number is read as minutes, matching the placeholder copy.
  const bare = text.match(/^(\d+(?:\.\d+)?)$/);
  return bare ? Math.round(Number(bare[1]) * 60) : 0;
};

/**
 * A DeFi Health Factor threshold → a positive number, or 0 when unusable.
 *
 * The health factor is a ratio (1.0 is the liquidation line, `INVALID_DEFI_THRESHOLD`),
 * so the trigger fires when a position drops below the level the user sets. Any
 * value at or below 0 is not a real threshold - it would either never fire or
 * match everything - so it is treated as unset, exactly as the backend does.
 */
export const parseHealthFactorThreshold = (input: unknown): number => {
  if (typeof input === "number") {
    return Number.isFinite(input) && input > 0 ? input : 0;
  }
  const text = asText(input);
  if (text.length === 0) return 0;
  const value = Number(text);
  return Number.isFinite(value) && value > 0 ? value : 0;
};

export interface NodeSetupIssue {
  /** The code the backend would raise for this, so copy is shared. */
  code: string;
  /** What is missing, phrased for the step's own subtitle. */
  message: string;
}

/**
 * The single source of truth for "this step is not fully set up": it drives the
 * orange dot on the node, the issues list, and the go-live gate, so all three
 * can never disagree. Mirrors the backend's per-node rules exactly (see
 * docs/backend.md "Automation builder issue codes").
 */
export const nodeSetupIssue = (
  node: Pick<IssueGraphNode, "type" | "isTrigger" | "triggerType" | "data">,
  context: { outgoingEdgeCount?: number } = {}
): NodeSetupIssue | null => {
  const data = isJsonObject(node.data) ? node.data : {};
  const type = asText(node.type);
  const triggerType =
    asText(node.triggerType) || asText(data.triggerType) || type;

  if (node.isTrigger) {
    // The DeFi Health Factor trigger is on-chain but is configured by a lending
    // pool + a health-factor level, NOT a contract + event like every other
    // on-chain trigger. Mirrors the backend's `INVALID_DEFI_POOL` /
    // `INVALID_DEFI_THRESHOLD` (docs/backend.md).
    if (triggerType === "defi_health_factor") {
      if (!field(data, "poolAddress") && !field(data, "pool")) {
        return { code: "INVALID_DEFI_POOL", message: "Needs a pool address" };
      }
      if (parseHealthFactorThreshold(data.threshold) <= 0) {
        return {
          code: "INVALID_DEFI_THRESHOLD",
          message: "Needs a health-factor level",
        };
      }
      return null;
    }
    if (OFFCHAIN_TRIGGERS.has(triggerType)) return null;
    if (!field(data, "contractAddress") && !field(data, "contract")) {
      return {
        code: "WATCH_NO_ADDRESS",
        message: "Needs a contract to watch",
      };
    }
    // Presets carry their own event names - only the generic trigger asks.
    if (GENERIC_ONCHAIN_TRIGGERS.has(triggerType) && !field(data, "event")) {
      return { code: "WATCH_NO_EVENT", message: "Needs an event to watch" };
    }
    return null;
  }

  switch (type) {
    case "email":
    case "send_email": {
      if (
        !field(data, "templateId") &&
        !field(data, "templateName") &&
        !field(data, "template") &&
        !field(data, "body") &&
        !field(data, "campaignId") &&
        // A node built in the visual editor is linked to its design by
        // `designId`; the HTML lives on that design row and the backend resolves
        // it at send time, so a linked design is valid content even when no
        // inline body currently rides on the node.
        !field(data, "designId")
      ) {
        return {
          code: "INVALID_EMAIL_CONFIG",
          message: "Write the email, pick a saved one, or paste HTML",
        };
      }
      if (!field(data, "subject")) {
        return {
          code: "INVALID_EMAIL_SUBJECT",
          message: "Needs a subject line",
        };
      }
      return null;
    }
    case "inapp":
    case "send_inapp":
      return field(data, "title") || field(data, "body")
        ? null
        : { code: "INVALID_INAPP_CONFIG", message: "Needs a title or body" };
    case "telegram":
    case "send_telegram":
      return field(data, "text")
        ? null
        : { code: "INVALID_TELEGRAM_CONFIG", message: "Needs a message" };
    case "wait":
      return parseDurationToSeconds(
        data.seconds ?? data.delaySeconds ?? data.duration ?? data.minutes
      ) > 0
        ? null
        : { code: "INVALID_WAIT_CONFIG", message: "Needs a duration" };
    case "branch":
      // The runtime needs somewhere to send both outcomes.
      return (context.outgoingEdgeCount ?? 0) >= 2
        ? null
        : {
            code: "INVALID_BRANCH_CONFIG",
            message: "Needs both paths connected",
          };
    case "tag":
    case "add_tag":
    case "remove_tag":
      return (Array.isArray(data.tags) && data.tags.length > 0) ||
        field(data, "tag")
        ? null
        : { code: "INVALID_TAG_CONFIG", message: "Needs a tag" };
    case "list":
    case "add_to_list":
      return field(data, "listId") || field(data, "listName")
        ? null
        : { code: "INVALID_LIST_CONFIG", message: "Needs a list" };
    case "webhook":
      return field(data, "url")
        ? null
        : { code: "INVALID_WEBHOOK_CONFIG", message: "Needs a URL" };
    case "dispatch":
    case "dispatch_campaign":
      return field(data, "campaignId")
        ? null
        : {
            code: "INVALID_CAMPAIGN_DISPATCH_CONFIG",
            message: "Needs a campaign",
          };
    default:
      return null;
  }
};
