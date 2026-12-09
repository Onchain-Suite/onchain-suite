/*
 * What each webhook topic means, for the endpoint form. The list of topics an
 * endpoint can subscribe to comes from the backend (`GET
 * /developer/webhooks/events`); this only adds the sentence beside each one. A
 * topic the backend adds before it is described here still shows, by its id.
 */

export const TOPIC_DESCRIPTIONS: Record<string, string> = {
  // Said as narrowly as the backend emits them (staging, 2026-12-09).
  "message.delivered":
    "A campaign or Loop email, or an in-app message, reached the person",
  "message.viewed": "An email was opened or an in-app message was seen",
  "message.clicked": "Someone clicked a link in a message",
  "contact.created":
    "A contact was added in the dashboard or by the wallet-holder sync",
  "contact.unsubscribed": "A contact unsubscribed through a campaign link",
  "automation.completed": "A contact finished a Loop",
  "email.sent": "A transactional email was handed to the mail server",
  "email.delivered":
    "A transactional email reached the recipient's inbox server",
  "email.delivery_delayed":
    "Delivery of a transactional email is being retried",
  "email.bounced": "A transactional email bounced",
  "email.complained": "A recipient marked a transactional email as spam",
  "email.failed": "A transactional email could not be sent",
  "email.suppressed":
    "A transactional email was skipped: the address is suppressed",
  "email.canceled": "A scheduled transactional email was canceled",
  "sending.suspended": "Transactional sending was paused for the workspace",
  "sending.resumed": "Transactional sending was turned back on",
};

/** Topic prefix -> the heading it sits under. */
export const TOPIC_GROUPS: Record<string, string> = {
  message: "Messages",
  contact: "Contacts",
  automation: "Loops",
  email: "Transactional email",
  sending: "Sending",
};
