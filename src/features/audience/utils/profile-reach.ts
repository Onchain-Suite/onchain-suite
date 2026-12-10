import {
  extractWalletFields,
  isSyntheticWalletEmail,
} from "@/audience/utils/contact-identity";
import { emailOptOut } from "@/audience/utils/email-opt-out";

export interface ProfileChannels {
  email?: boolean;
  inapp?: boolean;
  farcaster?: boolean;
  x?: boolean;
  telegram?: boolean;
  discord?: boolean;
}

/**
 * Read a profile row's real per-channel reachability object when present. The
 * backend sets these booleans only from real signals; callers fall back to a
 * heuristic only when the object is absent.
 */
export function readChannels(input: unknown): ProfileChannels | null {
  if (!input || typeof input !== "object") return null;
  const { channels } = input as { channels?: unknown };
  if (!channels || typeof channels !== "object" || Array.isArray(channels)) {
    return null;
  }
  return channels as Record<string, boolean>;
}

export interface ProfileReachResult {
  email: boolean;
  push: boolean;
}

/**
 * Per-profile channel reachability, the ONE definition the whole app shares so
 * the Audience overview tiles and the campaign audience picker agree. Prefers the
 * server's `channels` booleans; when the response omits them, falls back to
 * presence: email = a present, non-synthetic email OR a ZK-verified wallet
 * identity; push = a connected wallet. This is why an imported contact with a
 * plain email counts as email-reachable even though `/audience/overview`'s strict
 * aggregate reads it as 0. Either way an unsubscribed or suppressed contact is
 * not email-reachable: `channels.email` stays true for them, so the opt-out
 * ({@link emailOptOut}) is subtracted here.
 */
export function profileReach(input: unknown): ProfileReachResult {
  const obj =
    input && typeof input === "object"
      ? (input as Record<string, unknown>)
      : {};
  const optedOut = emailOptOut(input) !== null;
  const channels = readChannels(input);
  if (channels) {
    return {
      email: Boolean(channels.email) && !optedOut,
      push: Boolean(channels.inapp),
    };
  }
  const { walletFull } = extractWalletFields(input);
  const rawEmail = typeof obj.email === "string" ? obj.email : undefined;
  const hasRealEmail = Boolean(rawEmail && !isSyntheticWalletEmail(rawEmail));
  const verified = obj.status === "verified";
  return {
    email: (hasRealEmail || (verified && Boolean(walletFull))) && !optedOut,
    push: Boolean(walletFull),
  };
}
