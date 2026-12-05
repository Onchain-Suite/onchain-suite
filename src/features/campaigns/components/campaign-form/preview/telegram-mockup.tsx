interface TelegramMockupProps {
  text: string | undefined;
}

/** A Telegram-style bubble. Fixed Telegram palette (not themed) so the mock
 *  reads as the real app; allowlisted in `no-raw-colors`. */
export function TelegramMockup({ text }: TelegramMockupProps) {
  return (
    <div className="flex min-h-[320px] flex-col justify-end gap-2 bg-[#e7ebf0] p-4 dark:bg-slate-800/60">
      <div className="max-w-[80%] self-start whitespace-pre-wrap break-words rounded-2xl rounded-bl-md bg-white px-3 py-2 text-sm text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100">
        {(text ?? "").trim().length > 0
          ? text
          : "Your Telegram message will appear here."}
      </div>
    </div>
  );
}
