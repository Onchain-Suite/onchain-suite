/** How often the card read repeats while waiting for Stripe's webhook. */
export const CARD_POLL_INTERVAL_MS = 2500;
/** How long to wait for the saved card before giving up (the webhook is slow, not failed). */
export const CARD_POLL_GIVE_UP_MS = 15_000;
