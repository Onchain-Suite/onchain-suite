/** Canonical action type → ReactFlow renderer key. */
export const ACTION_RENDERER_BY_TYPE: Record<string, string> = {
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

/** ReactFlow renderer key → canonical action type. */
export const CANONICAL_ACTION_BY_RENDERER: Record<string, string> = {
  email: "send_email",
  inapp: "send_inapp",
  telegram: "send_telegram",
  dispatch: "dispatch_campaign",
  tag: "add_tag",
  list: "add_to_list",
  webhook: "webhook",
  wait: "wait",
  branch: "branch",
};

/**
 * The trigger and action types the backend's catalogs accept
 * (docs/backend.md → "Live workflow surface"). Only a fallback: the live
 * catalogs are the authority, and `GET /automations/builder/{triggers,actions}`
 * can add to this without a frontend release.
 */
export const KNOWN_TRIGGER_TYPES = [
  "segment_entered",
  "onchain_event",
  "holder_acquired",
  "governance_activity",
  "swap_completed",
  "liquidity_added",
  "borrow_opened",
  "exchange_outflow",
  "capital_withdrawn",
  "liquidation_detected",
  "approval_intent",
  "email_opened",
  "health_threshold",
  // Not in the doc's "Live workflow surface" list, but both have a runtime
  // trigger endpoint of their own (`/automations/runtime/triggers/…`), so the
  // fallback keeps them rather than hiding a working trigger when the catalog
  // fetch fails. The live catalog overrules this either way.
  "form_submitted",
  "list_joined",
  // The DeFi lending trigger. It is absent from both the doc's "Live workflow
  // surface" list AND `GET /automations/builder/triggers`, but the backend
  // validates its config (`INVALID_DEFI_POOL` / `INVALID_DEFI_THRESHOLD`) and
  // runs it on demand (`POST /automations/{id}/defi/health-factor/run`), so it
  // is a real node type the catalog just does not advertise. Keep it here so
  // the graph is never rejected as `UNSUPPORTED_NODE_TYPE` for a supported node.
  "defi_health_factor",
] as const;

export const KNOWN_ACTION_TYPES = [
  "send_email",
  "send_inapp",
  "send_telegram",
  "wait",
  "branch",
  "add_tag",
  "webhook",
  "dispatch_campaign",
] as const;
