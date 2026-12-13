/** Map an opaque Telegram error to plain-language guidance. */
export function explainTelegramError(lastError: string | null): string | null {
  if (!lastError) return null;
  const map: [RegExp, string][] = [
    [
      /unauthorized|\b401\b|invalid token/i,
      "Telegram rejected this token. Copy it again from @BotFather.",
    ],
    [
      /not found|\b404\b/i,
      "That bot doesn't exist. Check the token from @BotFather.",
    ],
    [/TELEGRAM_NOT_CONNECTED/i, "Connect the bot token first, then activate."],
  ];
  for (const [re, msg] of map) {
    if (re.test(lastError)) return msg;
  }
  return null;
}
