/** Deep-link section ids scrolled to via ?section=<id> (e.g. from CTAs). */
export const SENDER_ADDRESSES_SECTION_ID = "sender-addresses";
export const CONTRACTS_SECTION_ID = "contracts";

export const SCROLLABLE_SECTIONS: ReadonlySet<string> = new Set([
  SENDER_ADDRESSES_SECTION_ID,
  CONTRACTS_SECTION_ID,
]);

/**
 * Sending domains and their DNS records moved to Integrations -> Channels ->
 * Email (2026-11-12). Links to the old section, in bookmarks and in mail
 * already sent, are sent on to where it is now.
 */
export const MOVED_SENDER_VERIFICATION = "sender-verification";
