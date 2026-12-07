import { COSMOS_SOVREN_TRIGGER_TYPES } from "./builder-catalog";
import { fieldTriggerSetupIssue } from "./data-steps/field-trigger";
import { field, parseHealthFactorThreshold } from "./node-setup-issue-field";
import type { NodeSetupIssue } from "./node-setup-issue-types";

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

/** The setup check for a trigger node, given its resolved trigger type. */
export const triggerSetupIssue = (
  triggerType: string,
  data: Record<string, unknown>
): NodeSetupIssue | null => {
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
  if (triggerType === "field_changed") return fieldTriggerSetupIssue(data);
  if (OFFCHAIN_TRIGGERS.has(triggerType)) return null;
  // App events (POST /events) watch no contract.
  if (COSMOS_SOVREN_TRIGGER_TYPES.has(triggerType)) return null;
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
};
