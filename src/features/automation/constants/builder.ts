import type { PropertySelectOption } from "@/automation/components/flow-automation/property-select";

// Off-chain triggers whose core config is "which <resource>?" - they get a real
// dropdown of existing lists / tags / campaigns instead of a free-text field.
export const OFFCHAIN_LIST_TRIGGER_TYPES = new Set([
  "list_joined",
  "segment_entered",
  "segment_exited",
]);
export const OFFCHAIN_TAG_TRIGGER_TYPES = new Set(["tag_added"]);
export const OFFCHAIN_CAMPAIGN_TRIGGER_TYPES = new Set([
  "email_opened",
  "email_clicked",
  "campaign_completed",
]);
export const OFFCHAIN_FORM_TRIGGER_TYPES = new Set(["form_submitted"]);

/**
 * Maps an action catalog `type` (from GET /automations/builder/actions) to the
 * ReactFlow node renderer key above. Anything not listed falls through to its
 * own type (e.g. `wait`, `branch`). Triggers never use this - they all render
 * with the `trigger` node.
 */
export const ACTION_NODE_RENDERER: Record<string, string> = {
  send_email: "email",
  send_inapp: "inapp",
  send_telegram: "telegram",
  dispatch_campaign: "dispatch",
  add_tag: "tag",
  remove_tag: "tag",
  add_to_list: "list",
  remove_from_list: "list",
  webhook: "webhook",
  wait: "wait",
  branch: "branch",
};

/** HTTP methods for the webhook action's Method field. */
export const WEBHOOK_METHODS: PropertySelectOption[] = [
  { value: "POST", label: "POST" },
  { value: "GET", label: "GET" },
  { value: "PUT", label: "PUT" },
  { value: "PATCH", label: "PATCH" },
  { value: "DELETE", label: "DELETE" },
];

/** Chain scoping options for an on-chain trigger's Chain field. */
export const CHAIN_OPTIONS: PropertySelectOption[] = [
  { value: "All Chains", label: "All chains" },
  { value: "Ethereum", label: "Ethereum" },
  { value: "Base", label: "Base" },
  { value: "Optimism", label: "Optimism" },
  { value: "Arbitrum", label: "Arbitrum" },
  { value: "Polygon", label: "Polygon" },
  { value: "Solana", label: "Solana" },
];

/** The steps the "+" menu lists first. */
export const COMMON_STEP_TYPES = new Set([
  "send_email",
  "send_inapp",
  "wait",
  "branch",
  "add_tag",
]);

/** The builder's autosave debounce, in ms. */
export const AUTOSAVE_DELAY_MS = 1000;
