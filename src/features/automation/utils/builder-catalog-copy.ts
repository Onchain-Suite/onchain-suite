/**
 * Curated copy (nicer labels/descriptions) for the trigger types the backend
 * catalog exposes - see docs/backend.md `GET /automations/builder/triggers`.
 *
 * This is NOT the source of truth for what the palette shows. The live catalog
 * is (see `triggerCatalog`); this only supplies polished wording and the
 * offline fallback list. So it mirrors the documented trigger set exactly:
 * adding a curated entry does not make a trigger appear if the backend does not
 * support it, and a trigger the backend adds still shows (with its own label)
 * even without an entry here.
 */
export const FIXED_TRIGGERS: {
  type: string;
  label: string;
  description: string;
}[] = [
  {
    type: "onchain_event",
    label: "On-chain event",
    description: "Wallet interacts with a contract",
  },
  {
    type: "holder_acquired",
    label: "Token acquired",
    description: "A wallet acquires your token or NFT",
  },
  {
    type: "swap_completed",
    label: "Swap completed",
    description: "DEX trade or token exchange",
  },
  {
    type: "liquidity_added",
    label: "Liquidity added",
    description: "Deposits into your pools",
  },
  {
    type: "capital_withdrawn",
    label: "Capital withdrawn",
    description: "Burns, unstakes, or withdraws",
  },
  {
    type: "approval_intent",
    label: "Approval intent",
    description: "Approves a contract to spend",
  },
  {
    type: "borrow_opened",
    label: "Borrowed",
    description: "Opens a loan or draws credit",
  },
  {
    type: "liquidation_detected",
    label: "Liquidation",
    description: "A position was liquidated",
  },
  {
    type: "exchange_outflow",
    label: "Exchange outflow",
    description: "Tokens move out to a known exchange wallet",
  },
  {
    type: "governance_activity",
    label: "Governance activity",
    description: "Proposal or vote cast",
  },
  {
    type: "email_opened",
    label: "Email opened",
    description: "A recipient opens one of your emails",
  },
  {
    type: "field_changed",
    label: "Contact field changes",
    description: "A field crosses a line, becomes a value, or is cleared",
  },
  {
    type: "health_threshold",
    label: "Contact score threshold",
    description: "A contact's score crosses a level you set",
  },
  {
    type: "defi_health_factor",
    label: "Health factor crossed",
    description: "A lending position's health factor drops below your level",
  },
  {
    type: "form_submitted",
    label: "Form submitted",
    description: "Wallet completes a capture form",
  },
  {
    type: "list_joined",
    label: "Joined a list",
    description: "Wallet is added to a list",
  },
  {
    type: "segment_entered",
    label: "Segment entered",
    description: "Wallet joins a saved segment",
  },
];

/** The exact actions offered in the "Add step" grid + library. */
export const FIXED_ACTIONS: {
  type: string;
  label: string;
  description: string;
}[] = [
  {
    type: "send_email",
    label: "Send email",
    description: "Email or reusable template",
  },
  {
    type: "send_inapp",
    label: "Send in-app",
    description: "Push to the matched wallet",
  },
  {
    type: "send_telegram",
    label: "Send Telegram",
    description: "Message the wallet on Telegram",
  },
  { type: "wait", label: "Wait", description: "Pause the flow for a duration" },
  {
    type: "branch",
    label: "Branch",
    description: "Split paths on a condition",
  },
  {
    type: "add_tag",
    label: "Add tag",
    description: "Attach a tag to the contact",
  },
  {
    type: "add_to_list",
    label: "Add to list",
    description: "Add the contact to a list",
  },
  { type: "webhook", label: "Webhook", description: "Call an external URL" },
  {
    type: "dispatch_campaign",
    label: "Dispatch campaign",
    description: "Fire an existing campaign",
  },
];
export const CURATED_TRIGGER_COPY = new Map(
  FIXED_TRIGGERS.map((t) => [t.type, t])
);
export const CURATED_ACTION_COPY = new Map(
  FIXED_ACTIONS.map((a) => [a.type, a])
);

/**
 * Triggers the frontend supports on its own that the live catalog
 * (`GET /automations/builder/triggers`) does not return. `defi_health_factor` is
 * real - the backend validates its config and runs it on demand - it is simply
 * absent from the catalog endpoint, so it is merged into the palette and the
 * supported-types set here rather than depending on the fetch to surface it.
 */
export const CLIENT_TRIGGER_TYPES = ["defi_health_factor"] as const;
