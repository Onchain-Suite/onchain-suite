import type {
  ChannelFlags,
  WizardSummaryRow,
  WizardSummaryValues,
} from "@/campaigns/types/campaign-form";
import type { CampaignFormData } from "@/campaigns/validations";

export interface NamedTemplate {
  id: string;
  name?: string | null;
}

/** A template's display name for the summary: saved, then library, else a
 *  neutral label - never a raw backend id. */
export function resolveTemplateName(
  selectedId: string,
  saved: readonly NamedTemplate[],
  library: readonly NamedTemplate[]
): string {
  if (!selectedId) return "";
  const savedMatch = saved.find((t) => t.id === selectedId);
  if (savedMatch?.name) return savedMatch.name;
  const lib = library.find((t) => t.id === selectedId);
  if (lib?.name) return lib.name;
  // Unknown id (list still loading or a deleted template): never print a raw
  // backend id on the summary.
  const looksLikeId =
    !selectedId.includes(" ") && /^[a-z0-9]{16,}$/i.test(selectedId);
  return looksLikeId ? "Selected template" : selectedId;
}

/** The channel's display name in the summary and the send confirmation. */
/** Channel flag -> [label, fixed sender]. Email is the fallback (no flag set). */
const NON_EMAIL_CHANNELS: ReadonlyArray<
  readonly [keyof ChannelFlags, string, string]
> = [
  ["isTelegram", "Telegram", "Telegram bot"],
  ["isDiscord", "Discord", "Discord bot"],
  ["isWhatsapp", "WhatsApp", "Your WhatsApp number"],
  ["isSms", "SMS", "Your SMS number"],
  ["isX", "X", "Your X account"],
  ["isFarcaster", "Farcaster", "Your Farcaster account"],
  ["isPush", "In-app push", "In-app push"],
];

const nonEmailChannel = (flags: ChannelFlags) =>
  NON_EMAIL_CHANNELS.find(([flag]) => flags[flag]);

export function channelLabel(flags: ChannelFlags): string {
  return nonEmailChannel(flags)?.[1] ?? "Email";
}

export interface WizardSummaryInput {
  flags: ChannelFlags;
  campaignName: string;
  senderName: string | undefined;
  senderEmail: string | undefined;
  templateName: string;
  sendOption: CampaignFormData["sendOption"] | undefined;
}

/** Channel/sender/template/delivery rows of the persistent summary rail. */
export function buildWizardSummary({
  flags,
  campaignName,
  senderName,
  senderEmail,
  templateName,
  sendOption,
}: WizardSummaryInput): WizardSummaryValues {
  const fixedSender = nonEmailChannel(flags)?.[2];
  return {
    campaignName,
    channel: channelLabel(flags),
    sender:
      fixedSender ??
      ([senderName, senderEmail]
        .map((value) => (value ?? "").trim())
        .filter(Boolean)
        .join(" · ") ||
        "-"),
    template: templateName.length > 0 ? templateName : "-",
    delivery: sendOption === "schedule" ? "Scheduled" : "Send immediately",
  };
}

export interface PushRowsInput {
  ctaUrl: string | undefined;
  delivery: CampaignFormData["pushDelivery"] | undefined;
  expiresDays: string | undefined;
  smartSending: boolean | undefined;
}

/** In-app push surfaces different config than email (opens/expires vs
 *  sender/template), so its summary rows are overridden. */
export function buildPushRows({
  ctaUrl,
  delivery,
  expiresDays,
  smartSending,
}: PushRowsInput): WizardSummaryRow[] {
  return [
    { label: "Channel", value: "In-app push" },
    { label: "Opens", value: (ctaUrl ?? "").trim() || "-" },
    {
      label: "Delivery",
      value: delivery === "only-now" ? "Immediately" : "On next connect",
    },
    { label: "Expires", value: `${expiresDays ?? "14"} days` },
    { label: "Smart sending", value: smartSending ? "On" : "Off" },
  ];
}

export interface IdentityEmail {
  email: string;
  isDefault?: boolean;
}

export interface OrgNameRef {
  slug?: string | null;
  name?: string | null;
}

/** Org domain for the in-app preview: verified sending domain first, else a
 *  slug-derived org domain - never a generic platform host. */
export function derivePushAppDomain(
  verified: readonly IdentityEmail[],
  org: OrgNameRef | null | undefined
): string {
  const def = verified.find((i) => i.isDefault) ?? verified[0];
  const email = def?.email ?? "";
  const at = email.indexOf("@");
  const host = at >= 0 ? email.slice(at + 1).trim() : "";
  if (host.length > 0) return host;
  // The org's own simple-name domain (e.g. "acme.com"), never our
  // platform host.
  const slug = (org?.slug ?? org?.name ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, "");
  if (slug.length > 0) return slug.includes(".") ? slug : `${slug}.com`;
  return "your-dapp.com";
}

/** Org initials for the in-app notification badge. */
export function derivePushBrandMark(
  orgName: string | null | undefined
): string {
  const initials = (orgName ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return initials || "APP";
}
