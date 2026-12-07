import { isJsonObject } from "@/lib/utils";

import type { IssueGraphNode } from "./builder-issues-types";
import { branchSetupIssue } from "./data-steps/branch-rules";
import { waitSetupIssue } from "./data-steps/wait-config";
import { asText, field } from "./node-setup-issue-field";
import { triggerSetupIssue } from "./node-setup-issue-trigger";
import type { NodeSetupIssue } from "./node-setup-issue-types";
import { resolveTriggerType } from "./trigger-type";

export { parseHealthFactorThreshold } from "./node-setup-issue-field";
export type { NodeSetupIssue } from "./node-setup-issue-types";
export { parseDurationToSeconds } from "./wait-duration";

/*
 * Per-step setup checks: is this one step fully configured? Split out of
 * builder-issues.ts (CLAUDE.md 15.5) along the seam it already had: that file
 * builds and merges the issue LIST, this decides whether one step belongs on
 * it. builder-issues re-exports everything here, so callers are unchanged.
 */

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
  // A template-built trigger is the generic "trigger" card with its real type
  // in its data; reading only the card key took it for an on-chain trigger.
  const triggerType = resolveTriggerType(
    asText(node.triggerType) || asText(data.triggerType) || type,
    data
  );

  if (node.isTrigger) return triggerSetupIssue(triggerType, data);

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
      return waitSetupIssue(data);
    case "branch":
      // The runtime needs somewhere to send both outcomes.
      return (context.outgoingEdgeCount ?? 0) >= 2
        ? branchSetupIssue(data)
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
