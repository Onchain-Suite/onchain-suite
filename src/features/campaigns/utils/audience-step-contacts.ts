import {
  type AudienceProfile,
  deriveDisplayName,
  extractWalletFields,
  isSyntheticWalletEmail,
} from "@/audience";
import type { ContactOption } from "@/campaigns/components/campaign-form/audience-selector";

interface ProfileEnvelope {
  items?: AudienceProfile[];
  data?: AudienceProfile[];
}

interface ProfileWithFullName extends AudienceProfile {
  fullName?: unknown;
}

/** The profiles list is a bare array or an `{ items | data }` envelope. */
export const extractProfileRows = (res: unknown): AudienceProfile[] => {
  if (Array.isArray(res)) return res as AudienceProfile[];
  const envelope = res as ProfileEnvelope | null | undefined;
  if (Array.isArray(envelope?.items)) return envelope.items;
  if (Array.isArray(envelope?.data)) return envelope.data;
  return [];
};

/**
 * Maps a profile to a pickable contact. Keeps anyone reachable on at least one
 * channel (per-channel gating happens at render so switching channel never
 * refetches); returns null for a profile with no id or no channel at all.
 */
export const toContactOption = (
  profile: AudienceProfile
): ContactOption | null => {
  const id = typeof profile.id === "string" ? profile.id.trim() : "";
  if (id.length === 0) return null;
  const rawEmail =
    typeof profile.email === "string" ? profile.email.trim() : "";
  // A synthetic wallet-placeholder email is not a real, sendable email.
  const email =
    rawEmail.length > 0 && !isSyntheticWalletEmail(rawEmail) ? rawEmail : "";
  const { walletFull, wallet: walletShort } = extractWalletFields(profile);
  if (email.length === 0 && walletFull.length === 0) return null;
  return {
    id,
    email,
    walletAddress: walletFull,
    walletShort,
    name: deriveDisplayName({
      name: profile.name,
      fullName: (profile as ProfileWithFullName).fullName,
      email: email || undefined,
      wallet: walletFull,
      walletAddress: walletFull,
    }),
  };
};

export const toContactOptions = (res: unknown): ContactOption[] =>
  extractProfileRows(res)
    .map(toContactOption)
    .filter((c): c is ContactOption => c !== null);

/** Total contacts from the list meta, or null when the API does not say. */
export const extractTotalItems = (res: unknown): number | null => {
  const meta = (res as { meta?: { totalItems?: number } } | null)?.meta;
  return typeof meta?.totalItems === "number" ? meta.totalItems : null;
};
