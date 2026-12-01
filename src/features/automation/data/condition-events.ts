/**
 * Built-in events a goal or exit rule can name. They are not stored as app
 * events, so `GET /events/catalog` may not list them, but the runtime sees
 * them as they arrive (onchain-backend automations/API.md). Labels say what
 * the contact did, not the internal event name.
 */
export const BUILT_IN_CONDITION_EVENTS: readonly {
  value: string;
  label: string;
}[] = [
  { value: "email_opened", label: "Opened an email" },
  { value: "email_clicked", label: "Clicked an email link" },
  { value: "email_unsubscribed", label: "Unsubscribed" },
  { value: "segment_entered", label: "Joined a segment" },
  { value: "list_joined", label: "Joined a list" },
  { value: "form_submitted", label: "Submitted a form" },
  { value: "onchain_event", label: "Did something on-chain" },
];
