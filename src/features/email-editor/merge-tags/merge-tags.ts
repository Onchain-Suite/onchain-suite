import { resolvePersonSampleTags } from "./person-tags";

/**
 * Merge tags offered in inspect panels; resolved per-recipient at send time by
 * the backend render engine (docs/backend.md - `GET /email-builder/config`).
 * Only backend-recognised tokens are offered: an unknown token blocks the send,
 * so we never surface one the resolver can't fill. "Greeting name" is the
 * blank-safe default (first name -> ENS -> short wallet -> "there").
 */
export const MERGE_TAGS: { label: string; token: string }[] = [
  { label: "Greeting name", token: "greeting_name" },
  { label: "First name", token: "first_name" },
  { label: "ENS or wallet", token: "ens_or_wallet" },
  { label: "Wallet (short)", token: "wallet_short" },
  { label: "Wallet address", token: "wallet_address" },
  { label: "Unsubscribe link", token: "unsubscribe_url" },
  { label: "Manage preferences", token: "preference_center_url" },
];

/** Sample values used to preview merge tags in the builder (never sent). */
export const SAMPLE_TAG_VALUES: Record<string, string> = {
  greeting_name: "Alex",
  first_name: "Alex",
  ens_or_wallet: "vitalik.eth",
  wallet_short: "0x1a2…9f4b",
  wallet_address: "0x1a2b3c4d5e6f7890abcdef1234567890abcdef12",
  sender_name: "Your Company",
  postal_address: "123 Market St, San Francisco, CA 94103",
  sender_email: "hello@yourcompany.com",
  campaign_name: "Your campaign",
  unsubscribe_url: "https://example.com/u/8f3a2b",
  preference_center_url: "https://example.com/p/8f3a2b",
  // Back-compat alias for older saved footers still using this token.
  manage_preferences_url: "https://example.com/p/8f3a2b",
};

const TAG_RE = /\{\{\s*([a-z_]+)\s*\}\}/gi;

/**
 * Replace `{{ token }}` merge tags with preview-only sample values, so the
 * canvas reads like a real send. `overrides` win over {@link SAMPLE_TAG_VALUES}
 * (used to feed the org's real name/address into `sender_name`/`postal_address`).
 * Contact-field tags (`{{ person.points }}`) preview as `[points]`.
 */
export function resolveSampleTags(
  text: string,
  overrides: Record<string, string> = {}
): string {
  return resolvePersonSampleTags(text).replace(
    TAG_RE,
    (whole, token: string) => {
      const key = token.toLowerCase();
      const override = overrides[key]?.trim();
      if (override) return override;
      return SAMPLE_TAG_VALUES[key] ?? whole;
    }
  );
}
