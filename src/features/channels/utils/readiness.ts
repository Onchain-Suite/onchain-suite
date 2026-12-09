import { CHANNEL_META, CHANNEL_ORDER } from "../data/channels";
import type {
  ChannelId,
  ChannelReadiness,
  ChannelReadinessStatus,
  SocialChannelId,
} from "../types/channel";
import type { DomainStatus } from "./domain-status";

/** Same states as the integrations connection helper, kept local so this
 *  stays a dependency-free pure module. */
export type SocialConnectionState = "connected" | "broken" | "none";

/**
 * Normalized inputs the readiness derivation needs, independent of how each
 * channel's backend is shaped. The hook maps real service data to this; the
 * derivation below is pure so it is unit-tested without rendering or fetching.
 */
export interface ReadinessInputs {
  /** Normalized status of every sending domain. */
  domainStatuses: DomainStatus[];
  webPush: {
    hasKey: boolean;
    sessionCount: number | null;
    /**
     * Backend `installed` (#1145): the SDK has connected at least once, a
     * device registered, or a mobile credential verified. Durable, unlike the
     * live session count. Absent or null on a backend that predates it.
     */
    installed?: boolean | null;
  };
  mobilePush: { hasCredential: boolean; hasVerified: boolean };
  /**
   * Each social channel's saved connection (`/organization/connections`):
   * verified, saved but rejected by the platform, or absent. Missing = absent.
   */
  social?: Partial<Record<SocialChannelId, SocialConnectionState>>;
  /**
   * Channels whose setup could not be read, and why. A channel listed here
   * reads `unknown` unless what could be read already proves it connected.
   */
  unreadable?: Partial<Record<ChannelId, UnreadableReason>>;
}

/** Why a channel's setup could not be read. */
export type UnreadableReason = "role" | "error";

const UNREADABLE_BLOCKER: Record<UnreadableReason, string> = {
  role: "Only an owner or admin can see this setup",
  error: "Couldn't check this setup. Reload to try again",
};

const entry = (
  id: ChannelId,
  status: ChannelReadinessStatus,
  blocker: string | null
): ChannelReadiness => ({ id, label: CHANNEL_META[id].label, status, blocker });

/** Whether the SDK has proven itself installed: the backend's durable
 *  `installed` when it sends one, else a live session right now. */
export function webPushInstalled({
  installed,
  sessionCount,
}: ReadinessInputs["webPush"]): boolean {
  if (typeof installed === "boolean") return installed;
  return (sessionCount ?? 0) > 0;
}

/** Web in-app push: the SDK is provisioned once a publishable key exists, and
 *  proven once it is installed (nobody being online now does not undo it). */
export function webPushStatus(
  web: ReadinessInputs["webPush"]
): ChannelReadinessStatus {
  if (!web.hasKey) return "none";
  return webPushInstalled(web) ? "connected" : "pending";
}

/** Mobile push: a verified APNs/FCM credential is the strongest signal the app
 *  has today. (The reference also gates on a registered device token; the app
 *  has no such signal yet, so a verified credential reads as connected.) */
export function mobilePushStatus({
  hasCredential,
  hasVerified,
}: ReadinessInputs["mobilePush"]): ChannelReadinessStatus {
  if (hasVerified) return "connected";
  if (hasCredential) return "pending";
  return "none";
}

function emailEntry(domainStatuses: DomainStatus[]): ChannelReadiness {
  if (domainStatuses.includes("verified"))
    return entry("email", "connected", null);
  if (domainStatuses.includes("pending")) {
    return entry(
      "email",
      "pending",
      "A sending domain is waiting on DKIM and SPF"
    );
  }
  if (domainStatuses.includes("failed")) {
    return entry("email", "none", "A sending domain failed its DNS check");
  }
  return entry("email", "none", "No verified sending domain");
}

function pushEntry(
  web: ChannelReadinessStatus,
  mobile: ChannelReadinessStatus
): ChannelReadiness {
  const status: ChannelReadinessStatus =
    web === "connected" || mobile === "connected"
      ? "connected"
      : web === "pending" || mobile === "pending"
        ? "pending"
        : "none";
  const blocker =
    status === "connected"
      ? null
      : web === "pending"
        ? "The in-app SDK hasn't reported an active session yet"
        : mobile === "pending"
          ? "A mobile push credential is added but not verified"
          : "In-app push not set up";
  return entry("push", status, blocker);
}

/** What is missing, in the words of the thing that has to be connected. */
const NOT_CONNECTED: Record<SocialChannelId, string> = {
  x: "X app not connected",
  whatsapp: "Not connected to Meta",
  sms: "No SMS account connected",
  telegram: "No bot connected",
  discord: "No bot connected",
  farcaster: "No signer connected",
};

function socialEntry(
  id: SocialChannelId,
  state: SocialConnectionState = "none"
): ChannelReadiness {
  if (state === "connected") return entry(id, "connected", null);
  if (state === "broken") {
    return entry(
      id,
      "pending",
      `Saved, but ${CHANNEL_META[id].label} rejected the credential`
    );
  }
  return entry(id, "none", NOT_CONNECTED[id]);
}

/** Every channel's readiness in one list, so the UI never has to know how each
 *  channel's setup works, only whether it is done. */
export function deriveChannelReadiness(
  inputs: ReadinessInputs
): ChannelReadiness[] {
  const byId: Record<ChannelId, ChannelReadiness> = {
    email: emailEntry(inputs.domainStatuses),
    push: pushEntry(
      webPushStatus(inputs.webPush),
      mobilePushStatus(inputs.mobilePush)
    ),
    x: socialEntry("x", inputs.social?.x),
    whatsapp: socialEntry("whatsapp", inputs.social?.whatsapp),
    sms: socialEntry("sms", inputs.social?.sms),
    telegram: socialEntry("telegram", inputs.social?.telegram),
    discord: socialEntry("discord", inputs.social?.discord),
    farcaster: socialEntry("farcaster", inputs.social?.farcaster),
  };
  return CHANNEL_ORDER.map((id) => {
    const reason = inputs.unreadable?.[id];
    const known = byId[id];
    if (!reason || known.status === "connected") return known;
    return entry(id, "unknown", UNREADABLE_BLOCKER[reason]);
  });
}
