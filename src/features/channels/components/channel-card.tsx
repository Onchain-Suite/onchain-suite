import { ArrowRight01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";

import { CHANNEL_META } from "../data/channels";
import type { ChannelId, ChannelReadiness } from "../types/channel";
import { ChannelMark } from "./channel-mark";
import { ChannelStatusBadge } from "./channel-status-badge";

export interface ChannelCardProps {
  channel: ChannelReadiness;
  onOpen: (id: ChannelId) => void;
}

/**
 * One channel in the grid: its mark, name and whether it can send, what blocks
 * it (or who it reaches once nothing does), and the way in. The action button
 * stretches over the whole card, so the card is one click target with one
 * accessible name ("Set up Telegram") rather than a button holding a button.
 */
export function ChannelCard({ channel: c, onOpen }: ChannelCardProps) {
  const verb = c.status === "connected" ? "Manage" : "Set up";
  return (
    <FramePanel className="flex flex-col gap-4 transition-colors hover:bg-muted dark:hover:bg-muted/50">
      <div className="flex items-start gap-3">
        <ChannelMark channel={c.id} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h4 className="truncate text-sm font-medium text-foreground">
            {c.label}
          </h4>
          <p className="line-clamp-2 text-xs text-muted-foreground">
            {c.blocker ?? CHANNEL_META[c.id].reaches}
          </p>
        </div>
        <ChannelStatusBadge status={c.status} />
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
