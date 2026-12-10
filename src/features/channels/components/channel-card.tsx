import { ArrowRight01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { DotField } from "@/components/common/dot-field";
import { FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";

import { CHANNEL_META } from "../data/channels";
import type { ChannelId, ChannelReadiness } from "../types/channel";
import { CHANNEL_ICON } from "./channel-icons";
import { ChannelStatusBadge } from "./channel-status-badge";

export interface ChannelCardProps {
  channel: ChannelReadiness;
  onOpen: (id: ChannelId) => void;
}

/**
 * One channel in the grid, after ReUI's `card-30` tile: its mark in an icon
 * tile with whether it can send top right, then its name and what blocks it
 * (or who it reaches once nothing does), and the way in. The dotted header is
 * the one the Sources and Migrate cards carry. The action button stretches
 * over the whole card, so the card is one click target with one accessible
 * name ("Set up Telegram") rather than a button holding a button.
 */
export function ChannelCard({ channel: c, onOpen }: ChannelCardProps) {
  const verb = c.status === "connected" ? "Manage" : "Set up";
  return (
    <FramePanel className="isolate flex flex-col gap-3 transition-colors hover:bg-muted dark:hover:bg-muted/50">
      <DotField />
      <div className="flex items-start justify-between gap-3 pb-1">
        <IconTile aria-hidden="true" variant="elevated">
          <Icon icon={CHANNEL_ICON[c.id]} />
        </IconTile>
        <ChannelStatusBadge status={c.status} />
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <h4 className="truncate text-sm font-medium text-foreground">
          {c.label}
        </h4>
        <p className="line-clamp-2 text-xs text-muted-foreground">
          {c.blocker ?? CHANNEL_META[c.id].reaches}
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onOpen(c.id)}
        aria-label={`${verb} ${c.label}`}
        className="mt-auto self-start after:absolute after:inset-0"
      >
        {verb}
        <Icon icon={ArrowRight01Icon} />
      </Button>
    </FramePanel>
  );
}
