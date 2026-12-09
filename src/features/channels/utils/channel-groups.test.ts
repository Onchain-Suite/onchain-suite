import { describe, expect, it } from "vitest";

import { CHANNEL_META, CHANNEL_ORDER } from "../data/channels";
import type { ChannelReadiness } from "../types/channel";
import { CHANNEL_GROUPS, groupChannels } from "./channel-groups";

const all: ChannelReadiness[] = CHANNEL_ORDER.map((id) => ({
  id,
  label: CHANNEL_META[id].label,
  status: "none",
  blocker: null,
}));

describe("groupChannels", () => {
  it("puts every channel in exactly one group, in display order", () => {
    const groups = groupChannels(all);
    expect(groups.map((g) => g.id)).toEqual(["owned", "messaging", "social"]);
    expect(groups.flatMap((g) => g.channels.map((c) => c.id)).sort()).toEqual(
      [...CHANNEL_ORDER].sort()
    );
  });

  it("groups by how a channel reaches people", () => {
    const ids = Object.fromEntries(
      groupChannels(all).map((g) => [g.id, g.channels.map((c) => c.id)])
    );
    expect(ids.owned).toEqual(["email", "push"]);
    expect(ids.messaging).toEqual(["whatsapp", "sms"]);
    expect(ids.social).toEqual(["x", "telegram", "discord", "farcaster"]);
  });

  it("leaves out a group with nothing in it", () => {
    const groups = groupChannels(all.filter((c) => c.id === "email"));
    expect(groups.map((g) => g.id)).toEqual(["owned"]);
  });

  it("covers every channel kind", () => {
    const kinds = new Set(CHANNEL_GROUPS.flatMap((g) => g.kinds));
    for (const id of CHANNEL_ORDER) {
      expect(kinds.has(CHANNEL_META[id].kind)).toBe(true);
    }
  });
});
