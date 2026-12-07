/**
 * Trigger types that are NOT on-chain (so they don't get a contract/event
 * placeholder). Everything else in the trigger catalog - `onchain_event` and the
 * business presets like `holder_acquired` - is treated as on-chain.
 */
export const NON_ONCHAIN_TRIGGER_TYPES = new Set([
  "segment_entered",
  "list_joined",
  "form_submitted",
  "email_opened",
  "email_clicked",
  "health_threshold",
  // A contact field making a transition (points crossed 1,000). It reads the
  // contact's own data, so it is never on-chain.
  "field_changed",
  // Custom Events API triggers. Not on-chain in the EVM/contract sense: they
  // carry no contract/event address and must NOT show the "save a contract"
  // nudge. The generic Custom Event, plus the Sovren (sovr-1 Cosmos) presets,
  // which reach automations through POST /events rather than a contract log.
  "custom_event",
  "sovren_license_assigned",
  "sovren_license_reserve_issued",
  "sovren_license_activated",
  "sovren_rewards_claimed",
]);

/**
 * Trigger `type`s that fire from on-chain activity - used to split the left
 * palette into "On-chain triggers" vs "Off-chain triggers" (everything else in
 * the trigger catalog, e.g. form_submitted / joined_list / segment_entered).
 */
export const ON_CHAIN_TRIGGER_TYPES = new Set([
  "onchain",
  "trigger",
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
  // Sector-spanning primitives (onchain-backend #315).
  "staked",
  "unstaked",
  "loan_repaid",
  "rewards_claimed",
  "position_opened",
  "position_closed",
  "nft_sold",
  "nft_listed",
  "bridged",
  "large_transfer",
  "supply_change",
  "delegated",
  "attestation",
  // Grouped on-chain (it reads lending positions), but configured by pool +
  // threshold rather than contract + event, so it is routed to its own config
  // panel and excluded from the contract/event fields below.
  "defi_health_factor",
]);

/**
 * The only on-chain triggers where the user picks the raw contract event
 * themselves. The business presets ("Token acquired", "Swap completed", …) have
 * an IMPLIED event: the runtime maps the preset type onto the concrete
 * event(s) + payload filters, so the builder hides the event picker for them
 * and asks for nothing but the contract. Keeps the common case ("notify me when
 * a wallet acquires my token") down to a single input.
 */
export const GENERIC_ONCHAIN_TRIGGER_TYPES = new Set([
  "onchain",
  "trigger",
  "onchain_event",
]);

/**
 * Cosmos / Sovren triggers (Custom Events API). Sovren (sovr-1) is a Cosmos
 * chain with no contracts, so it reaches automations through POST /events, not
 * the contract-watching on-chain path. These get their OWN palette group so
 * users find them instead of hunting the generic off-chain bucket: the generic
 * Custom Event trigger plus the four Sovren presets. Kept separate from both
 * ON_CHAIN_TRIGGER_TYPES (which routes to the EVM contract panel) and the
 * off-chain group (where they are not discoverable as "the Sovren triggers").
 */
export const COSMOS_SOVREN_TRIGGER_TYPES = new Set([
  "custom_event",
  "sovren_license_assigned",
  "sovren_license_reserve_issued",
  "sovren_license_activated",
  "sovren_rewards_claimed",
]);
/**
 * All canonical trigger `type`s (used to recognize a trigger node whether it was
 * created via drag - renderer key "trigger" - or loaded from a template, where
 * `node.type` is the canonical type like "holder_acquired").
 */
export const TRIGGER_NODE_TYPES = new Set([
  "trigger",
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
  "segment_entered",
  "segment_exited",
  "list_joined",
  "form_submitted",
  "email_opened",
  "email_clicked",
  "tag_added",
  "campaign_completed",
  "health_threshold",
  "defi_health_factor",
  "field_changed",
  // Custom Events API triggers. Must be recognized here too, or a saved
  // automation/template loaded with one of these as its `node.type` fails the
  // trigger check and the go-live gate falsely reports MISSING_TRIGGER.
  "custom_event",
  "sovren_license_assigned",
  "sovren_license_reserve_issued",
  "sovren_license_activated",
  "sovren_rewards_claimed",
]);

/**
 * The goal event a given TRIGGER type would collide with.
 *
 * Every on-chain trigger - holder_acquired, swap_completed, approval_intent and
 * the rest - reaches the runtime as a single `onchain_event`, and every list
 * trigger as `segment_entered`. So the collision is by ingest path, not by card
 * name: a flow triggered on "Holder acquired" with an on-chain goal converts on
 * the very event that enrolled the contact.
 */
export const TRIGGER_TO_GOAL_EVENT: Record<string, string> = {
  onchain_event: "onchain_event",
  holder_acquired: "onchain_event",
  governance_activity: "onchain_event",
  swap_completed: "onchain_event",
  liquidity_added: "onchain_event",
  borrow_opened: "onchain_event",
  exchange_outflow: "onchain_event",
  capital_withdrawn: "onchain_event",
  liquidation_detected: "onchain_event",
  approval_intent: "onchain_event",
  segment_entered: "segment_entered",
  list_joined: "segment_entered",
  form_submitted: "form_submitted",
  email_opened: "email_opened",
  email_clicked: "email_clicked",
};

/**
 * Is this node the flow's trigger? A trigger can arrive three ways, and ALL of
 * them must count or the go-live gate falsely reports MISSING_TRIGGER on a live,
 * configured trigger: the generic trigger card (`type === "trigger"`), a
 * type-specific trigger card whose renderer key IS the trigger type (e.g. a
 * loaded `onchain_event` node rendered by `TriggerNodeA`), or a node that only
 * records the trigger type in its data. `inspectNode` (the orange-dot check) and
 * the go-live issue list must agree, so both call this one helper.
 */
export const nodeIsTrigger = (type?: string, triggerType?: string): boolean =>
  type === "trigger" ||
  TRIGGER_NODE_TYPES.has(type ?? "") ||
  TRIGGER_NODE_TYPES.has(triggerType ?? "");
