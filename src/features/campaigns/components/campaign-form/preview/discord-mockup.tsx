interface DiscordMockupProps {
  text: string | undefined;
  channelId: string | undefined;
}

/** A Discord-style message. Fixed Discord palette (not themed) so the mock
 *  reads as the real app; allowlisted in `no-raw-colors`. */
export function DiscordMockup({ text, channelId }: DiscordMockupProps) {
  return (
    <div className="flex min-h-[320px] flex-col justify-end gap-2 bg-[#313338] p-4">
      <div className="whitespace-pre-wrap break-words px-1 py-2 text-sm text-slate-100">
        {(text ?? "").trim().length > 0
          ? text
          : "Your Discord message will appear here."}
      </div>
      <div className="px-1 text-[11px] text-slate-400">
        {(channelId ?? "").trim().length > 0
          ? `→ channel ${channelId}`
          : "Set a channel ID in the composer."}
      </div>
    </div>
  );
}
