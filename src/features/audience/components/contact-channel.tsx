import {
  AtSymbolIcon,
  ChatBubbleLeftRightIcon,
  CheckCircleIcon,
  HashtagIcon,
  PaperAirplaneIcon,
} from "@heroicons/react/24/outline";

/** One reachable-channel row in the contact slide-over. */
export function ContactChannel({
  icon,
  label,
  status,
  linked,
}: {
  icon: React.ReactNode;
  label: string;
  status: string;
  linked: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        {icon}
      </span>
      <p className="shrink-0 text-sm font-medium text-foreground">{label}</p>
      <span
        className="min-w-0 flex-1 truncate text-right text-xs text-muted-foreground"
        title={status}
      >
        {status}
      </span>
      {linked ? (
        <CheckCircleIcon
          className="size-5 shrink-0 text-emerald-500"
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}

/**
 * Social channels shown as sibling rows under Email + In-app push (CLAUDE.md
 * 0.5.4). `channelKey` is the reachability flag on `AudienceChannels`;
 * `handleKey` is where the visible handle lives in `extractSocialHandles` (X's
 * handle is `twitter`), if any. A row renders only when the channel is actually
 * reachable, so an empty contact shows just the channels it has.
 */
export const SOCIAL_CHANNELS: Array<{
  channelKey: "x" | "telegram" | "discord" | "farcaster";
  label: string;
  icon: React.ReactNode;
  handleKey?: "twitter" | "telegram" | "discord";
}> = [
  {
    channelKey: "x",
    label: "X",
    icon: <AtSymbolIcon className="size-4" aria-hidden="true" />,
    handleKey: "twitter",
  },
  {
    channelKey: "telegram",
    label: "Telegram",
    icon: <PaperAirplaneIcon className="size-4" aria-hidden="true" />,
    handleKey: "telegram",
  },
  {
    channelKey: "discord",
    label: "Discord",
    icon: <ChatBubbleLeftRightIcon className="size-4" aria-hidden="true" />,
    handleKey: "discord",
  },
  {
    channelKey: "farcaster",
    label: "Farcaster",
    icon: <HashtagIcon className="size-4" aria-hidden="true" />,
  },
];
