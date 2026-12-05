export interface SocialHandles {
  ens?: string;
  twitter?: string;
  discord?: string;
  telegram?: string;
  farcaster?: string;
}

const readString = (obj: Record<string, unknown> | null, key: string) => {
  if (!obj) return "";
  const value = obj[key];
  return typeof value === "string" ? value.trim() : "";
};

const sanitizeHandle = (value: string) => {
  const trimmed = value.trim();
  if (trimmed.length === 0) return "";
  return trimmed.startsWith("@") ? trimmed.slice(1) : trimmed;
};

export function extractSocialHandles(input: unknown): SocialHandles {
  if (!input || typeof input !== "object") return {};
  const obj = input as Record<string, unknown>;
  const attributes = (obj.attributes &&
    typeof obj.attributes === "object" &&
    obj.attributes !== null &&
    !Array.isArray(obj.attributes)) as Record<string, unknown> | false;

  const root = attributes ? attributes : obj;
  const nestedSocials =
    root.socials &&
    typeof root.socials === "object" &&
    root.socials !== null &&
    !Array.isArray(root.socials)
      ? (root.socials as Record<string, unknown>)
      : null;
  const nestedIdentities =
    root.identities &&
    typeof root.identities === "object" &&
    root.identities !== null &&
    !Array.isArray(root.identities)
      ? (root.identities as Record<string, unknown>)
      : null;

  const ens =
    readString(root, "ens") ||
    readString(root, "ensName") ||
    readString(root, "ens_name") ||
    readString(nestedSocials, "ens") ||
    readString(nestedIdentities, "ens");

  const twitterRaw =
    readString(root, "twitter") ||
    readString(root, "twitterHandle") ||
    readString(root, "twitter_handle") ||
    readString(root, "x") ||
    readString(root, "xHandle") ||
    readString(nestedSocials, "twitter") ||
    readString(nestedSocials, "x");
  const twitter = sanitizeHandle(twitterRaw);

  const discord =
    readString(root, "discord") ||
    readString(root, "discordUsername") ||
    readString(root, "discord_username") ||
    readString(nestedSocials, "discord") ||
    readString(nestedIdentities, "discord");

  const telegramRaw =
    readString(root, "telegram") ||
    readString(root, "telegramHandle") ||
    readString(root, "telegram_handle") ||
    readString(nestedSocials, "telegram") ||
    readString(nestedIdentities, "telegram");
  const telegram = sanitizeHandle(telegramRaw);

  const farcasterRaw =
    readString(root, "farcaster") ||
    readString(root, "warpcast") ||
    readString(root, "farcasterHandle") ||
    readString(nestedSocials, "farcaster") ||
    readString(nestedIdentities, "farcaster");
  const farcaster = sanitizeHandle(farcasterRaw);

  const next: SocialHandles = {};
  if (ens) next.ens = ens;
  if (twitter) next.twitter = twitter;
  if (discord) next.discord = discord;
  if (telegram) next.telegram = telegram;
  if (farcaster) next.farcaster = farcaster;
  return next;
}
