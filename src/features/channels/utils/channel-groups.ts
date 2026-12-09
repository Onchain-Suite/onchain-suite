/**
 * The Channels tab's sections: channels grouped by how they reach people, so a
 * grid of eight reads as three short sets rather than one long one.
 *
 * Pure, no React.
 */
import { CHANNEL_META } from "../data/channels";
import type { ChannelKind, ChannelReadiness } from "../types/channel";

export interface ChannelGroupDef {
  id: "owned" | "messaging" | "social";
  label: string;
  kinds: readonly ChannelKind[];
}

/** In display order. Every kind belongs to exactly one group. */
export const CHANNEL_GROUPS: readonly ChannelGroupDef[] = [
  { id: "owned", label: "Email and push", kinds: ["email", "inapp"] },
  { id: "messaging", label: "Messaging", kinds: ["dm"] },
  { id: "social", label: "Social", kinds: ["post"] },
];

export interface ChannelGroup {
  id: ChannelGroupDef["id"];
  label: string;
  channels: ChannelReadiness[];
}

/** Long-form name of each sending model, for a channel's details. */
export const KIND_LABEL: Record<ChannelKind, string> = {
  email: "Email",
  inapp: "In-app message",
  dm: "Direct message",
  post: "Broadcast post",
};

/**
 * The channels in each group, keeping the order they came in. A group with no
 * channels is left out, so nothing renders an empty heading.
 */
export function groupChannels(
  readiness: readonly ChannelReadiness[]
): ChannelGroup[] {
  return CHANNEL_GROUPS.map((g) => ({
    id: g.id,
    label: g.label,
    channels: readiness.filter((c) =>
      g.kinds.includes(CHANNEL_META[c.id].kind)
    ),
  })).filter((g) => g.channels.length > 0);
}
