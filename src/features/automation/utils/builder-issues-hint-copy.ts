/**
 * Fix-it copy per issue code. These are the EXACT codes the backend throws
 * (docs/backend.md, "Automation builder issue codes"): match on the code, never
 * on the message, since messages are prose and get reworded. An unknown code
 * falls through to the token rules below - and then to no hint, never a wrong
 * one.
 */
export const ISSUE_HINTS: Record<string, string> = {
  // Node-scoped errors - each carries a nodeId, so the panel can jump to it.
  UNSUPPORTED_NODE_TYPE:
    "This step type is not in the trigger or action catalog. Delete it and add a current one from the left panel.",
  INVALID_EMAIL_CONFIG:
    "Open the step and pick an email template (or write an inline body).",
  INVALID_EMAIL_SUBJECT: "Open the step and write a subject line.",
  INVALID_EMAIL_RECIPIENTS:
    "This step sends to a wallet list but the list is empty. Add wallets, or switch it back to the triggering wallet.",
  INVALID_WAIT_CONFIG:
    "Open the step and set a duration - the runtime needs a positive number of seconds, minutes, or days.",
  INVALID_BRANCH_CONFIG:
    "A branch needs both paths wired up. Connect the Yes and the No handle to a step.",
  INVALID_WEBHOOK_CONFIG: "Open the step and add the URL to POST to.",
  INVALID_TAG_CONFIG: "Open the step and choose at least one tag.",
  INVALID_DEFI_POOL:
    "Open the trigger and paste the lending pool address to read positions from.",
  INVALID_DEFI_THRESHOLD:
    "Open the trigger and set the health-factor level to fire below - 1.0 is the liquidation line.",
  INVALID_CAMPAIGN_DISPATCH_CONFIG:
    "Open the step and choose the campaign to dispatch.",
  INVALID_CAMPAIGN_RECIPIENTS:
    "This dispatch sends to a wallet list but the list is empty. Add wallets, or switch it back to the triggering wallet.",
  INVALID_INAPP_RECIPIENTS:
    "This push sends to a wallet list but the list is empty. Add wallets, or switch it back to the triggering wallet.",

  // Steps on the contact's own data (field-changed trigger, waits, paths).
  FIELD_TRIGGER_KEY_MISSING: "Open the trigger and pick the field to watch.",
  FIELD_TRIGGER_VALUE_MISSING:
    "Open the trigger and type the value the change is about.",
  FIELD_TRIGGER_KEY_UNDEFINED:
    "Define this field in Settings, Contact fields, or pick one that exists.",
  WAIT_EVENT_MISSING: "Open the wait and pick the event it waits for.",
  WAIT_DURATION_TOO_LONG:
    "Shorten the wait: up to 90 days for an event, 365 for a fixed time.",
  WAIT_FILTER_UNSUPPORTED:
    "Built-in events carry no properties. Remove the filter, or wait for one of your own events.",
  BRANCH_CONDITION_MISSING: "Open the If / else and add a rule to the path.",
  BRANCH_TARGET_MISSING:
    "Put a step on the Yes path, or choose where the path goes.",

  // Graph-scoped errors - no nodeId, deliberately: they are about the graph.
  EMPTY_FLOW: "Drag a trigger from the left panel onto the canvas to start.",
  MISSING_TRIGGER:
    "Every flow starts with one trigger. Add one from the left panel, then connect it to the first step.",
  INVALID_EDGE:
    "A connection points at a step that is no longer in the flow. Delete the line and draw it again.",

  // Warnings - these never block publishing.
  DISCONNECTED_NODES:
    "Nothing reaches these steps, so they will never run. Connect them to the flow, or delete them.",

  // Watch-registration skips (publish response). The graph published fine, but
  // this trigger is subscribed to nothing and will never fire.
  WATCH_NO_CHAIN: "Open the trigger and choose the chain to watch.",
  WATCH_NO_ADDRESS:
    "Open the trigger and choose (or paste) the contract address to watch.",
  WATCH_NO_EVENT:
    "Open the trigger and pick the event to watch, or paste the contract ABI.",
  WATCH_EVENT_NOT_IN_ABI:
    "The chosen event is not in this contract's ABI. Pick one of its real events.",
  WATCH_EVENT_AMBIGUOUS:
    "This ABI has several events. Open the trigger and pick the one to watch.",
  WATCH_EVENT_UNREADABLE:
    "The ABI or event signature would not parse. Paste the contract ABI again.",
  WATCH_ACTOR_REQUIRED:
    "This event names no wallet, so an email or push has nobody to go to. Paste the ABI so the recipient can be decoded, or use a webhook step instead.",

  WATCH_NOT_REGISTERED:
    "This automation was published before watch registration existed. Publish it again to subscribe the trigger.",
  WATCH_FAILED:
    "The subscription could not be established. Check the chain and contract, then publish again.",
  WATCH_DRAINING:
    "Nothing binds this watch any more - it is being released. Publish again to re-subscribe.",

  // Local pre-flight codes with no backend equivalent.
  MULTIPLE_TRIGGERS:
    "An automation has a single entry point. Delete the extra triggers.",
  NO_ACTIONS: "Add at least one action under the trigger.",
  INVALID_INAPP_CONFIG: "Open the step and write the push title and body.",
  INVALID_LIST_CONFIG: "Open the step and choose the list to add contacts to.",
  SENDER_NOT_VERIFIED:
    "Verify a sending domain in Settings - Gmail and Outlook reject unauthenticated senders.",
};
