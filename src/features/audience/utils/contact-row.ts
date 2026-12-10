import type { AudienceProfile } from "../audience.service";
import type { ContactFieldValues } from "../contracts";
import { readFieldValues } from "./contact-fields";
import { type EmailOptOut, emailOptOut } from "./email-opt-out";
import {
  deriveDisplayName,
  extractChain,
  extractSocialHandles,
  extractWalletFields,
  formatRelativeTime,
  isAddressLike,
  isSyntheticWalletEmail,
  normalizeTags,
  portfolioUsd,
  profileReach,
  readChannels,
  readOnchainFreshness,
  type SocialHandles,
} from "./index";
import { type LifecycleStage, stageForProfile } from "./lifecycle";

/** One contacts-table row, derived once per page from a profile. */
export interface ContactRow {
  id: string;
  displayName: string;
  hasNamedIdentity: boolean;
  walletFull: string;
  walletShort: string;
  /** Chain label to badge, only set when the contact has a wallet. */
  chain?: string;
  email?: string; // real (non-synthetic) email only
  verified: boolean;
  tags: string[];
  lastActive?: string;
  /** On-chain portfolio value in USD (what the wallet holds), not est. LTV. */
  portfolioUsd?: number;
  /** When the on-chain figures are as of, and whether a chain was left out. */
  onchainAsOf: string | null;
  onchainPartial: boolean | null;
  /** 0-100 health score, when the backend has scored the contact. */
  health?: number;
  reach: { email: boolean; push: boolean; x: boolean };
  /** Why email is off although the address is on file, else null. */
  emailOptOut: EmailOptOut | null;
  /** Captured social handles (X/Telegram/Discord/Farcaster), for row glyphs. */
  socials: SocialHandles;
  /** Derived lifecycle stage (FE-first; see utils/lifecycle). */
  stage: LifecycleStage;
  /** Org-defined field values (`include=fields`), defaults applied. */
  fields: ContactFieldValues;
}

export const toContactRow = (p: AudienceProfile): ContactRow => {
  const { walletFull, wallet } = extractWalletFields(p);
  const rawEmail = typeof p.email === "string" ? p.email : undefined;
  const email =
    rawEmail && !isSyntheticWalletEmail(rawEmail) ? rawEmail : undefined;
  const socials = extractSocialHandles(p.attributes ?? p);
  // A "named" identity is a real name or ENS - not an email local-part. Wallet
  // contacts without one show the address itself (matching the reference).
  const nameField = typeof p.name === "string" ? p.name.trim() : "";
  const named =
    nameField && !isAddressLike(nameField)
      ? nameField
      : (socials.ens ?? undefined);
  const hasNamedIdentity = Boolean(walletFull) && Boolean(named);
  const displayName = named ?? (walletFull ? wallet : deriveDisplayName(p));
  const verified = p.status === "verified";
  const lastAction =
    p.lastAction && typeof p.lastAction === "object"
      ? (p.lastAction as Record<string, unknown>)
      : undefined;
  const lastActionAt = lastAction?.at ?? lastAction?.time;
  const onchainUsd = portfolioUsd(p);
  const freshness = readOnchainFreshness(p);
  // Prefer the server's real per-channel reachability; fall back to a heuristic
  // only when the API didn't return a `channels` object.
  const channels = readChannels(p);

  return {
    id: p.id,
    displayName,
    hasNamedIdentity,
    walletFull,
    walletShort: wallet,
    chain: extractChain(p, walletFull) ?? undefined,
    email,
    verified,
    tags: normalizeTags(p.tags),
    lastActive:
      typeof lastActionAt === "string" || typeof lastActionAt === "number"
        ? formatRelativeTime(new Date(lastActionAt))
        : undefined,
    portfolioUsd: onchainUsd ?? undefined,
    onchainAsOf: freshness.asOf,
    onchainPartial: freshness.partial,
    health:
      typeof p.healthScore === "number" && Number.isFinite(p.healthScore)
        ? Math.max(0, Math.min(100, p.healthScore))
        : undefined,
    // Email/push come from the shared `profileReach` (the ONE definition the
    // campaign audience picker also uses), so the tiles and the campaign
    // "Everyone" count can't disagree. `x` stays local (not part of send).
    reach: {
      ...profileReach(p),
      x: channels ? Boolean(channels.x) : Boolean(socials.twitter),
    },
    emailOptOut: emailOptOut(p),
    socials,
    stage: stageForProfile(p),
    fields: readFieldValues(p.fields),
  };
};
