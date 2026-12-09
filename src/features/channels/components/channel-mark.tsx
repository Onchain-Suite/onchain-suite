import { Icon } from "@/components/common";

import { cn } from "@/lib/utils";

import type { ChannelId } from "../types/channel";
import { CHANNEL_ICON } from "./channel-icons";

export interface ChannelMarkProps {
  channel: ChannelId;
  className?: string;
}

/** A channel's glyph on a muted tile, the channel's face in lists and headers. */
export function ChannelMark({ channel, className }: ChannelMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground",
        className
      )}
    >
      <Icon icon={CHANNEL_ICON[channel]} className="size-1/2" />
    </span>
  );
}
