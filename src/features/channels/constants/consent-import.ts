import type { ConsentColumn } from "@/channels/utils/consent-csv";

/** Each consent column as the CSV header people type. */
export const COLUMN_LABEL: Record<ConsentColumn, string> = {
  walletAddress: "wallet",
  phone: "phone",
  consentedAt: "consented_at",
  source: "source",
  ipAddress: "ip",
};

/** Why a row was refused, in words, keyed by the API's reason code. */
export const REASON: Record<string, string> = {
  wallet_missing: "no wallet",
  wallet_invalid: "wallet isn't a valid address",
  phone_missing: "no phone number",
  phone_invalid:
    "phone number isn't valid (add the country code, or set a default country)",
  consented_at_missing: "no consent date",
  consented_at_invalid: "consent date isn't a date",
  consented_at_in_future: "consent date is in the future",
  consented_at_too_old: "consent date is before 2000",
  source_missing: "no source",
  bind_failed: "couldn't be saved, try again",
};
