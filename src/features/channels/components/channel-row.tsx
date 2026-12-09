import { ArrowRight01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";

import { CHANNEL_META } from "../data/channels";
import type { ChannelId, ChannelReadiness } from "../types/channel";
import { ChannelMark } from "./channel-mark";
import { ChannelStatusBadge } from "./channel-status-badge";

export interface ChannelRowProps {
  channel: ChannelReadiness;
  onOpen: (id: ChannelId) => void;
}

/**
 * One channel in the list: its mark and name, what blocks it (or who it
 * reaches once nothing does), whether it can send, and the way in.
 */
export function ChannelRow({ channel: c, onOpen }: ChannelRowProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(c.id)}
      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none dark:hover:bg-muted/50 dark:focus-visible:bg-muted/50"
    >
      <ChannelMark channel={c.id} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-medium text-foreground">
          {c.label}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {c.blocker ?? CHANNEL_META[c.id].reaches}
        </span>
      </span>
      <ChannelStatusBadge status={c.status} />
      <span className="hidden w-20 shrink-0 items-center justify-end gap-0.5 text-xs font-medium text-muted-foreground sm:inline-flex">
        {c.status === "connected" ? "Manage" : "Set up"}
        <Icon icon={ArrowRight01Icon} className="size-4" />
      </span>
    </button>
  );
}
